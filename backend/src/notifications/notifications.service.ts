import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { Notification, NotificationType } from './notification.entity';
import { RealtimeGateway } from '../realtime/realtime.gateway';

export interface PublicNotification {
  id: string;
  type: NotificationType;
  actor: {
    id: string;
    username: string;
    displayName?: string;
    avatar?: string;
  };
  post: { id: string; excerpt: string } | null; //excerpt so the bell can say WHICH post without a 2nd request
  isRead: boolean;
  createdAt: Date;
}

const LIST_LIMIT = 30; //the dropdown only shows the newest ones, older ones stay in the db
const EXCERPT_LENGTH = 60;

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private notificationsRepository: Repository<Notification>,
    private realtime: RealtimeGateway,
  ) {}

  private readonly logger = new Logger(NotificationsService.name);

  private toPublic(n: Notification): PublicNotification {
    return {
      id: n.id,
      type: n.type,
      actor: {
        id: n.actor.id,
        username: n.actor.username,
        displayName: n.actor.displayName ?? undefined,
        avatar: n.actor.avatarUrl ?? undefined,
      },
      post: n.post
        ? { id: n.post.id, excerpt: n.post.content.slice(0, EXCERPT_LENGTH) }
        : null,
      isRead: n.isRead,
      createdAt: n.createdAt,
    };
  }

  //called by likes/reblogs/follows AFTER their own save worked. never throws: a broken notification
  //shouldnt turn a successful like into an error, so callers dont have to catch anything
  notify(
    recipientId: string,
    actorId: string,
    type: NotificationType,
    postId?: string,
  ): void {
    this.create(recipientId, actorId, type, postId).catch((err) =>
      this.logger.error(err),
    );
  }

  //the opposite, for unlike/unreblog/unfollow. without it like -> unlike -> like spams the author
  //and the bell keeps "x liked your post" for a like that doesnt exist anymore
  retract(
    recipientId: string,
    actorId: string,
    type: NotificationType,
    postId?: string,
  ): void {
    this.remove(recipientId, actorId, type, postId).catch((err) =>
      this.logger.error(err),
    );
  }

  private async create(
    recipientId: string,
    actorId: string,
    type: NotificationType,
    postId?: string,
  ): Promise<void> {
    if (recipientId === actorId) return; //liking/reblogging your own post isnt news to you

    const saved = await this.notificationsRepository.save(
      this.notificationsRepository.create({
        recipient: { id: recipientId },
        actor: { id: actorId },
        type,
        post: postId ? { id: postId } : null,
      }),
    );
    //reload so actor (eager) and post are full objects, save() only gives back the ids we passed in
    const full = await this.notificationsRepository.findOne({
      where: { id: saved.id },
      relations: { post: true },
    });
    if (full) {
      this.realtime.emitToUser(
        recipientId,
        'notification:new',
        this.toPublic(full),
      );
    }
  }

  private async remove(
    recipientId: string,
    actorId: string,
    type: NotificationType,
    postId?: string,
  ): Promise<void> {
    const rows = await this.notificationsRepository.find({
      where: {
        recipient: { id: recipientId },
        actor: { id: actorId },
        type,
        post: postId ? { id: postId } : IsNull(),
      },
    });
    if (rows.length === 0) return;

    const ids = rows.map((r) => r.id);
    //how many of them were still unread, so the bell can fix its badge even when the deleted one
    //is older than what the frontend loaded and it cant check isRead itself
    const unreadRemoved = rows.filter((r) => !r.isRead).length;
    await this.notificationsRepository.remove(rows);
    this.realtime.emitToUser(recipientId, 'notification:deleted', {
      ids,
      unreadRemoved,
    });
  }

  async findForUser(
    userId: string,
  ): Promise<{ items: PublicNotification[]; unreadCount: number }> {
    const [rows, unreadCount] = await Promise.all([
      this.notificationsRepository.find({
        where: { recipient: { id: userId } },
        relations: { post: true },
        order: { createdAt: 'DESC' },
        take: LIST_LIMIT,
      }),
      //counted in the db, not from items: could be more than LIST_LIMIT unread
      this.notificationsRepository.count({
        where: { recipient: { id: userId }, isRead: false },
      }),
    ]);
    return { items: rows.map((n) => this.toPublic(n)), unreadCount };
  }

  //recipient in the where so you cant mark someone elses notification by guessing its id
  //(404 instead of 403 so it doesnt even confirm the id exists)
  async markRead(userId: string, id: string): Promise<{ message: string }> {
    const result = await this.notificationsRepository.update(
      { id, recipient: { id: userId } },
      { isRead: true },
    );
    if (!result.affected) {
      throw new NotFoundException('notification not found');
    }
    this.realtime.emitToUser(userId, 'notification:read', { ids: [id] }); //other tabs drop the badge too
    return { message: 'notification marked as read' };
  }

  async markAllRead(userId: string): Promise<{ message: string }> {
    await this.notificationsRepository.update(
      { recipient: { id: userId }, isRead: false },
      { isRead: true },
    );
    this.realtime.emitToUser(userId, 'notification:read', { ids: 'all' });
    return { message: 'all notifications marked as read' };
  }
}
