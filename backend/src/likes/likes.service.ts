import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { Like } from './like.entity';
import { Post } from '../posts/post.entity';
import { UsersService } from '../users/users.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/notification.entity';
import { BlocksService } from '../blocks/blocks.service';

const PG_UNIQUE_VIOLATION = '23505';

@Injectable()
export class LikesService {
  constructor(
    @InjectRepository(Like)
    private likesRepository: Repository<Like>,
    @InjectRepository(Post)
    private postsRepository: Repository<Post>,
    private usersService: UsersService,
    private realtime: RealtimeGateway,
    private notifications: NotificationsService,
    private blocksService: BlocksService,
  ) {}

  private readonly logger = new Logger(LikesService.name);

  //db first, socket second: only called after the like/unlike is actually saved
  //not awaited by the callers: the like already worked, so a failed announcement just gets logged
  //instead of turning a successful like into an error for the user
  //2 events: post:likedByMe -> only to the room of the user who clicked (all THEIR tabs, nobody else) so their
  //heart fills/empties in every tab. otherwise tab 2 still thinks its not liked and sends a 2nd like
  //post:likes -> to everyone, the new TOTAL not +1/-1, so a tab that missed an event or already
  //updated itself (the person who clicked) just ends up with the right number instead of counting twice
  private async announceLike(
    postId: string,
    userId: string,
    isLiked: boolean,
  ): Promise<void> {
    this.realtime.emitToUser(userId, 'post:likedByMe', { postId, isLiked });
    const likesCount = await this.likesRepository.count({
      where: { post: { id: postId } },
    });
    this.realtime.emitToAll('post:likes', { postId, likesCount });
  }

  async like(postId: string, userId: string): Promise<{ message: string }> {
    const post = await this.postsRepository.findOne({ where: { id: postId } });
    if (!post) {
      throw new NotFoundException('post not found');
    }

    if (await this.blocksService.isBlockedEitherWay(userId, post.author.id)) {
      throw new ForbiddenException('you cant interact with this user');
    }

    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new NotFoundException('user not found');
    }

    const existing = await this.likesRepository.findOne({
      where: { post: { id: postId }, user: { id: userId } },
    });
    if (existing) {
      throw new ConflictException('already liked');
    }

    //two requests at once (double click) can both pass the check above, then the
    //second insert hits the unique(user, post) constraint. same answer as the check, not a 500
    try {
      await this.likesRepository.save(
        this.likesRepository.create({ post, user }),
      );
    } catch (err) {
      if (
        err instanceof QueryFailedError &&
        (err.driverError as { code?: string }).code === PG_UNIQUE_VIOLATION
      ) {
        throw new ConflictException('already liked');
      }
      throw err;
    }
    this.announceLike(postId, userId, true).catch((err) =>
      this.logger.error(err),
    );
    this.notifications.notify(
      post.author.id,
      userId,
      NotificationType.LIKE,
      postId,
    );
    return { message: 'post liked' };
  }

  async unlike(postId: string, userId: string): Promise<{ message: string }> {
    const existing = await this.likesRepository.findOne({
      where: { post: { id: postId }, user: { id: userId } },
      relations: { post: true }, //post (and its eager author) to know whose notification to retract
    });
    if (!existing) {
      throw new NotFoundException('like not found');
    }

    await this.likesRepository.remove(existing);
    this.announceLike(postId, userId, false).catch((err) =>
      this.logger.error(err),
    );
    this.notifications.retract(
      existing.post.author.id,
      userId,
      NotificationType.LIKE,
      postId,
    );
    return { message: 'post unliked' };
  }

  async likedPostIds(userId: string): Promise<string[]> {
    const rows = await this.likesRepository
      .createQueryBuilder('l')
      .select('"l"."postId"', 'postId')
      .where('"l"."userId" = :userId', { userId })
      .getRawMany<{ postId: string }>();
    return rows.map((r) => r.postId);
  }

  //one grouped query for the whole feed instead of a count() per post.
  //posts with no likes just arent in the map, callers default to 0
  async countsForPosts(postIds: string[]): Promise<Map<string, number>> {
    if (postIds.length === 0) return new Map();
    const rows = await this.likesRepository
      .createQueryBuilder('l')
      .select('"l"."postId"', 'postId')
      .addSelect('COUNT(*)', 'count')
      .where('"l"."postId" IN (:...postIds)', { postIds })
      .groupBy('"l"."postId"')
      .getRawMany<{ postId: string; count: string }>(); //pg returns COUNT as a string (bigint)
    return new Map(rows.map((r) => [r.postId, Number(r.count)]));
  }
}
