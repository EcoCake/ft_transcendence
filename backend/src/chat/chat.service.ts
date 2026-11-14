import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, QueryFailedError, Repository } from 'typeorm';
import { Conversation, ConversationStatus } from './conversation.entity';
import { Message } from './message.entity';
import type { InboxBox } from './dto/chat.dto';
import type { User } from '../users/user.entity';
import type { PublicAuthor } from '../posts/posts.service';
import { UsersService } from '../users/users.service';
import { FollowsService } from '../follows/follows.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { BlocksService } from '../blocks/blocks.service';

const PAGE_SIZE = 30; //messages per history page

export type MessageResponse = {
  id: string;
  conversationId: string;
  sender: PublicAuthor;
  content: string;
  createdAt: Date;
  readAt: Date | null;
};

//a conversation as seen by ONE of the two users, isRequest/isPending/unreadCount depend on who asks
export type ConversationSummary = {
  id: string;
  otherUser: PublicAuthor;
  isRequest: boolean; //someone you dont follow mutually wrote to you, lives in your requests box
  isPending: boolean; //you wrote to them, waiting for them to accept
  lastMessage: MessageResponse | null;
  unreadCount: number; //messages from the other person you havent read
  updatedAt: Date; //last message time, or creation time if still empty
  blockedByMe: boolean; //I blocked them: window shows an unblock bar instead of the input
  blockedMe: boolean; //they blocked me: input locked with a generic "cant reply" note
};

@Injectable()
export class ChatService {
  constructor(
    @InjectRepository(Conversation)
    private conversationsRepository: Repository<Conversation>,
    @InjectRepository(Message)
    private messagesRepository: Repository<Message>,
    private usersService: UsersService,
    private followsService: FollowsService,
    private realtime: RealtimeGateway,
    private blocksService: BlocksService,
  ) {}

  private readonly logger = new Logger(ChatService.name);

  //find or create the conversation with someone. nothing is sent yet, so an empty one
  //doesnt show up in anyones list until the first message
  async start(meId: string, otherId: string): Promise<ConversationSummary> {
    if (meId === otherId) {
      throw new BadRequestException('cannot message yourself');
    }

    const pairKey = this.pairKeyOf(meId, otherId);
    let conversation = await this.conversationsRepository.findOne({
      where: { pairKey },
    });

    if (!conversation) {
      const [me, other] = await Promise.all([
        this.usersService.findById(meId),
        this.usersService.findById(otherId),
      ]);
      if (!me || !other) {
        throw new NotFoundException('user not found');
      }
      const mutual = await this.followsService.isMutual(meId, otherId);
      conversation = await this.createOrRefetch(
        this.conversationsRepository.create({
          pairKey,
          initiator: me,
          recipient: other,
          status: mutual
            ? ConversationStatus.ACCEPTED
            : ConversationStatus.REQUEST,
          lastMessageAt: null,
        }),
      );
    }

    return (await this.summarize(meId, [conversation]))[0];
  }

  //inbox = accepted + the ones you started, requests = strangers who wrote to you. newest first
  async list(meId: string, box: InboxBox): Promise<ConversationSummary[]> {
    const all = await this.summariesFor(meId);
    return all.filter((c) => (box === 'requests' ? c.isRequest : !c.isRequest));
  }

  //for the navbar badge: how many conversations have something unread, per box
  async unreadCounts(
    meId: string,
  ): Promise<{ inbox: number; requests: number }> {
    const all = await this.summariesFor(meId);
    const unread = all.filter((c) => c.unreadCount > 0);
    return {
      inbox: unread.filter((c) => !c.isRequest).length,
      requests: unread.filter((c) => c.isRequest).length,
    };
  }

  async findOne(
    meId: string,
    conversationId: string,
  ): Promise<ConversationSummary> {
    const conversation = await this.loadForUser(conversationId, meId);
    return (await this.summarize(meId, [conversation]))[0];
  }

  //one page of history, oldest -> newest so the frontend can render it as is
  //before = id of the oldest message you already have, gives you the page right above it
  async messages(
    meId: string,
    conversationId: string,
    before?: string,
  ): Promise<{ messages: MessageResponse[]; hasMore: boolean }> {
    const conversation = await this.loadForUser(conversationId, meId);

    const qb = this.messagesRepository
      .createQueryBuilder('m')
      .leftJoinAndSelect('m.sender', 'sender') //eager doesnt apply to query builders
      .where('m.conversationId = :conversationId', { conversationId })
      .orderBy('m.createdAt', 'DESC')
      .addOrderBy('m.id', 'DESC') //tie breaker, two messages can share a timestamp
      .take(PAGE_SIZE + 1); //one extra to know if theres more

    if (before) {
      //cursor by id instead of by date: js dates lose postgres microseconds, comparing in sql doesnt
      //row comparison so a message with the same createdAt but a smaller id isnt skipped
      qb.andWhere(
        '(m.createdAt, m.id) < (SELECT "createdAt", "id" FROM "message" WHERE "id" = :before AND "conversationId" = :conversationId)',
        { before },
      );
    }

    const rows = await qb.getMany();
    const hasMore = rows.length > PAGE_SIZE;
    const page = rows.slice(0, PAGE_SIZE).reverse();
    const showReceipts = conversation.status === ConversationStatus.ACCEPTED;
    return { messages: page.map((m) => this.toMessage(m, showReceipts)), hasMore };
  }

  async send(
    meId: string,
    conversationId: string,
    content: string,
  ): Promise<MessageResponse> {
    const conversation = await this.loadForUser(conversationId, meId);
    //either direction: you cant write to someone you blocked or who blocked you
    if (
      await this.blocksService.isBlockedEitherWay(
        meId,
        this.otherOf(conversation, meId).id,
      )
    ) {
      throw new ForbiddenException('you cant message this user');
    }
    const sender = await this.usersService.findById(meId);
    if (!sender) {
      throw new NotFoundException('user not found');
    }

    const saved = await this.messagesRepository.save(
      this.messagesRepository.create({ conversationId, sender, content }),
    );

    //the recipient writing accepts a request (same as hitting accept), and also reopens one they
    //declined earlier, e.g. by hitting "Message" on the senders profile later on
    const accepts =
      conversation.recipient.id === meId &&
      (conversation.status === ConversationStatus.REQUEST ||
        conversation.status === ConversationStatus.DECLINED);
    //update() with only the changed columns, not save(conversation): save writes back every field we
    //loaded, so a send racing an accept could flip status back to request with its stale copy
    await this.conversationsRepository.update(
      { id: conversationId },
      {
        lastMessageAt: saved.createdAt,
        ...(accepts && { status: ConversationStatus.ACCEPTED }),
      },
    );
    conversation.lastMessageAt = saved.createdAt;
    if (accepts) conversation.status = ConversationStatus.ACCEPTED;

    const message = this.toMessage(saved);
    this.announceMessage(conversation, message).catch((err) =>
      this.logger.error(err),
    );
    return message;
  }

  //you opened the conversation: everything the other person sent is now read
  async markRead(meId: string, conversationId: string): Promise<void> {
    const conversation = await this.loadForUser(conversationId, meId);
    const readAt = new Date();

    const result = await this.messagesRepository
      .createQueryBuilder()
      .update(Message)
      .set({ readAt })
      .where('"conversationId" = :conversationId', { conversationId })
      .andWhere('"senderId" != :meId', { meId })
      .andWhere('"readAt" IS NULL')
      .execute();
    if (!result.affected) return; //nothing new, no event

    const event = { conversationId, readerId: meId, readAt };
    this.realtime.emitToUser(meId, 'conversation:read', event); //your other tabs clear the badge
    //read receipts only in accepted dms: opening a request (or one you declined) shouldnt tell
    //the sender you saw it. summarize first, it upgrades the status if you became mutuals
    await this.summarize(meId, [conversation]);
    if (conversation.status === ConversationStatus.ACCEPTED) {
      this.realtime.emitToUser(
        this.otherOf(conversation, meId).id,
        'conversation:read',
        event,
      );
    }
  }

  async accept(
    meId: string,
    conversationId: string,
  ): Promise<ConversationSummary> {
    const conversation = await this.loadRequestForRecipient(
      conversationId,
      meId,
    );
    conversation.status = ConversationStatus.ACCEPTED;
    await this.conversationsRepository.update(
      { id: conversationId },
      { status: ConversationStatus.ACCEPTED },
    );

    //both sides move it: out of my requests, and the sender stops seeing "pending"
    for (const user of [conversation.initiator, conversation.recipient]) {
      const [summary] = await this.summarize(user.id, [conversation]);
      this.realtime.emitToUser(user.id, 'conversation:updated', summary);
    }
    return (await this.summarize(meId, [conversation]))[0];
  }

  //silent decline (like instagram): nothing is deleted. it vanishes from YOUR lists for good, the sender
  //isnt told and keeps seeing "pending", so they cant tell they got declined or just start a new request
  //(the conversation for this pair still exists, start() hands them the same declined one back)
  async decline(meId: string, conversationId: string): Promise<void> {
    await this.loadRequestForRecipient(conversationId, meId);
    await this.conversationsRepository.update(
      { id: conversationId },
      { status: ConversationStatus.DECLINED },
    );
    //only your own tabs, the sender gets no event at all
    this.realtime.emitToUser(meId, 'conversation:deleted', { conversationId });
  }

  //---------- helpers ----------

  //every non empty conversation of mine, newest first, as summaries
  //minus the ones I declined, those never show up in my lists again
  private async summariesFor(meId: string): Promise<ConversationSummary[]> {
    const conversations = await this.conversationsRepository
      .createQueryBuilder('c')
      .leftJoinAndSelect('c.initiator', 'initiator')
      .leftJoinAndSelect('c.recipient', 'recipient')
      .where('(initiator.id = :meId OR recipient.id = :meId)', { meId })
      .andWhere('c.lastMessageAt IS NOT NULL')
      .andWhere('NOT (c.status = :declined AND recipient.id = :meId)', {
        declined: ConversationStatus.DECLINED,
      })
      .orderBy('c.lastMessageAt', 'DESC')
      .getMany();
    return this.summarize(meId, conversations);
  }

  //turns conversations into summaries for one user, batched: a fixed number of queries no matter
  //how many conversations (same idea as the like/comment counts in the feed)
  private async summarize(
    meId: string,
    conversations: Conversation[],
  ): Promise<ConversationSummary[]> {
    if (conversations.length === 0) return [];
    const ids = conversations.map((c) => c.id);

    const otherIds = conversations.map((c) => this.otherOf(c, meId).id);
    const [mutuals, lastMessages, unread, blocks] = await Promise.all([
      this.followsService.mutualsAmong(meId, otherIds),
      this.lastMessagesOf(ids),
      this.unreadCountsOf(ids, meId),
      this.blocksService.statesAmong(meId, otherIds),
    ]);

    //they follow each other now -> its a normal dm from here on, even if one unfollows later
    const upgraded = conversations.filter(
      (c) =>
        c.status === ConversationStatus.REQUEST &&
        mutuals.has(this.otherOf(c, meId).id),
    );
    if (upgraded.length > 0) {
      await this.conversationsRepository.update(
        { id: In(upgraded.map((c) => c.id)) },
        { status: ConversationStatus.ACCEPTED },
      );
      upgraded.forEach((c) => (c.status = ConversationStatus.ACCEPTED));
    }

    return conversations.map((c) => {
      const lastMessage = lastMessages.get(c.id);
      const block = blocks.get(this.otherOf(c, meId).id);
      return {
        id: c.id,
        otherUser: this.toPublicAuthor(this.otherOf(c, meId)),
        isRequest:
          c.status === ConversationStatus.REQUEST && c.recipient.id === meId,
        //declined looks exactly like a still open request to the sender, thats the whole point
        isPending:
          c.status !== ConversationStatus.ACCEPTED && c.initiator.id === meId,
        lastMessage: lastMessage
          ? this.toMessage(lastMessage, c.status === ConversationStatus.ACCEPTED)
          : null,
        unreadCount: unread.get(c.id) ?? 0,
        updatedAt: c.lastMessageAt ?? c.createdAt,
        blockedByMe: block?.blockedByMe ?? false,
        blockedMe: block?.blockedMe ?? false,
      };
    });
  }

  //newest message of each conversation in one query, postgres DISTINCT ON keeps the first row per group
  private async lastMessagesOf(
    conversationIds: string[],
  ): Promise<Map<string, Message>> {
    const messages = await this.messagesRepository
      .createQueryBuilder('m')
      .distinctOn(['m.conversationId'])
      .leftJoinAndSelect('m.sender', 'sender')
      .where('m.conversationId IN (:...conversationIds)', { conversationIds })
      .orderBy('m.conversationId')
      .addOrderBy('m.createdAt', 'DESC')
      .addOrderBy('m.id', 'DESC')
      .getMany();
    return new Map(messages.map((m) => [m.conversationId, m]));
  }

  private async unreadCountsOf(
    conversationIds: string[],
    meId: string,
  ): Promise<Map<string, number>> {
    const rows = await this.messagesRepository
      .createQueryBuilder('m')
      .select('m.conversationId', 'conversationId')
      .addSelect('COUNT(*)', 'count')
      .where('m.conversationId IN (:...conversationIds)', { conversationIds })
      .andWhere('"m"."senderId" != :meId', { meId })
      .andWhere('m.readAt IS NULL')
      .groupBy('m.conversationId')
      .getRawMany<{ conversationId: string; count: string }>(); //pg COUNT comes back as a string
    return new Map(rows.map((r) => [r.conversationId, Number(r.count)]));
  }

  //db first, socket second: both users get the message plus their OWN updated summary,
  //so the inbox can move it to the top / bump the unread count without refetching
  private async announceMessage(
    conversation: Conversation,
    message: MessageResponse,
  ): Promise<void> {
    //declined: only the sender (always the initiator here, the recipient writing reopens it) sees
    //their own message, the recipient gets nothing. thats what makes the decline silent
    const audience =
      conversation.status === ConversationStatus.DECLINED
        ? [conversation.initiator]
        : [conversation.initiator, conversation.recipient];
    for (const user of audience) {
      const [summary] = await this.summarize(user.id, [conversation]);
      this.realtime.emitToUser(user.id, 'message:new', {
        message,
        conversation: summary,
      });
    }
  }

  //404 instead of 403 for conversations that arent yours, dont confirm someone elses exists
  private async loadForUser(
    conversationId: string,
    meId: string,
  ): Promise<Conversation> {
    const conversation = await this.conversationsRepository.findOne({
      where: { id: conversationId },
    });
    if (
      !conversation ||
      (conversation.initiator.id !== meId && conversation.recipient.id !== meId)
    ) {
      throw new NotFoundException('conversation not found');
    }
    return conversation;
  }

  //accept/decline: only the recipient, and only while its still a request
  private async loadRequestForRecipient(
    conversationId: string,
    meId: string,
  ): Promise<Conversation> {
    const conversation = await this.loadForUser(conversationId, meId);
    const [summary] = await this.summarize(meId, [conversation]); //also upgrades it if you became mutuals
    if (!summary.isRequest) {
      throw new ForbiddenException('not a message request for you');
    }
    return conversation;
  }

  //two people opening a chat at the same time both miss the findOne, the unique pairKey
  //makes the second insert fail, then we just return the row the first one created
  private async createOrRefetch(
    conversation: Conversation,
  ): Promise<Conversation> {
    try {
      return await this.conversationsRepository.save(conversation);
    } catch (err) {
      const isDuplicate =
        err instanceof QueryFailedError &&
        (err.driverError as { code?: string }).code === '23505';
      if (!isDuplicate) throw err;
      const existing = await this.conversationsRepository.findOne({
        where: { pairKey: conversation.pairKey },
      });
      if (!existing) throw err;
      return existing;
    }
  }

  private pairKeyOf(a: string, b: string): string {
    return [a, b].sort().join(':');
  }

  private otherOf(conversation: Conversation, meId: string): User {
    return conversation.initiator.id === meId
      ? conversation.recipient
      : conversation.initiator;
  }

  private toPublicAuthor(user: User): PublicAuthor {
    return {
      id: user.id,
      name: user.displayName ?? user.username,
      username: user.username,
      avatar: user.avatarUrl ?? undefined,
      isOnline: user.isOnline,
      role: user.role,
    };
  }

  //showReceipts false = request or declined: readAt is still stored (so "seen" shows up if its accepted
  //later) but never sent out, else the sender sees "seen" on a request that was only opened or declined
  private toMessage(message: Message, showReceipts = true): MessageResponse {
    return {
      id: message.id,
      conversationId: message.conversationId,
      sender: this.toPublicAuthor(message.sender),
      content: message.content,
      createdAt: message.createdAt,
      readAt: showReceipts ? message.readAt : null,
    };
  }
}
