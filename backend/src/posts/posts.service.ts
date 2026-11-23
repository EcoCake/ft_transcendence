import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { Post, PostType } from './post.entity';
import { CreatePostDto } from './dto/create-post.dto';
import { UsersService } from '../users/users.service';
import { User, UserRole } from '../users/user.entity';
import { LikesService } from '../likes/likes.service';
import { ReblogsService } from '../reblogs/reblogs.service';
import { CommentsService } from '../comments/comments.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { deleteUpload } from '../multer.config';
import type { SearchSort } from './dto/search-posts.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/notification.entity';

//what the feed is allowed to show about a posts author NOT the full User row:
//Post.author is eager loaded so without this GET /api/posts would hand out every
//posters email (and anything else on we have in the entity) to anyone logged in or not.
//shape matches frontend/src/types/post.ts PostAuthor (name/avatar not name/avatarUrl) so
//useFeed.ts can consume this directly once its wired up. User has no separate display

export interface PublicAuthor {
  id: string;
  name: string;
  username: string;
  avatar?: string;
  isOnline: boolean;
  role: UserRole; //public on purpose: the frontend shows a shield (mod) / sword (admin) next to the name
}
export type PostResponse = Omit<Post, 'author'> & {
  author: PublicAuthor;
  likesCount: number;
  reblogsCount: number;
  commentsCount: number;
};

export const FEED_PAGE_SIZE = 20;
export const SEARCH_PAGE_SIZE = 20;

@Injectable()
export class PostsService {
  constructor(
    @InjectRepository(Post)
    private postsRepository: Repository<Post>,
    private usersService: UsersService,
    private likesService: LikesService,
    private reblogsService: ReblogsService,
    private commentsService: CommentsService,
    private realtime: RealtimeGateway,
    private notifications: NotificationsService,
  ) {}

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

  private toResponse(
    post: Post,
    likesCount = 0,
    reblogsCount = 0,
    commentsCount = 0,
  ): PostResponse {
    return {
      ...post,
      author: this.toPublicAuthor(post.author),
      likesCount,
      reblogsCount,
      commentsCount,
    };
  }

  async create(dto: CreatePostDto, authorId: string, imageUrl?: string): Promise<PostResponse> {
    //authorId comes from the verified JWT (JwtAuthGuard) not the request body so this can only
    //ever be the logged in user. still refetch instead of trusting the token blindly incase the
    //account got deleted after the token was issued
    const author = await this.usersService.findById(authorId);
    if (!author) {
      throw new NotFoundException('author not found');
    }

    const post = this.postsRepository.create({
      author,
      content: dto.content,
      tags: dto.tags ?? [],
      type: dto.type ?? PostType.TEXT,
      imageUrl, //written by the controller from the saved file, nolonger from the request body
      linkUrl: dto.linkUrl,
      quoteAttribution: dto.quoteAttribution,
    });

    //if this throws, UploadCleanupInterceptor on the controller deletes the uploaded file
    const saved = await this.postsRepository.save(post);
    const response = this.toResponse(saved);
    //db first, socket second: everyone elses feed gets the new post on top without a refresh.
    //same public shape as GET /posts (toPublicAuthor) so no email or other private fields go out
    this.realtime.emitToAll('post:created', response);
    return response;
  }

  //newest go top so dont impact bookmark/cursor, bookmark at createdAt of 20ths for next 20, hasMore checks for 21 if true we can load more
  async findAll(
    before?: Date,
    limit = FEED_PAGE_SIZE,
  ): Promise<{ items: PostResponse[]; hasMore: boolean }> {
    const posts = await this.postsRepository.find({
      where: before ? { createdAt: LessThan(before) } : {},
      order: { createdAt: 'DESC' },
      take: limit + 1,
    });
    const hasMore = posts.length > limit;
    return { items: await this.withCounts(posts.slice(0, limit)), hasMore };
  }

  //everything one profile shows: their own posts + the ones they reblogged, newest first.
  //not paged, one persons posts stay small and the tab titles show the full counts
  async findForProfile(userId: string): Promise<PostResponse[]> {
    const posts = await this.postsRepository
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.author', 'author') //eager doesnt apply to query builders so gotta manually send
      .where('author.id = :userId', { userId })
      .orWhere(
        'EXISTS (SELECT 1 FROM reblog r WHERE r."postId" = p.id AND r."userId" = :userId)',
        { userId },
      )
      .orderBy('p.createdAt', 'DESC')
      .getMany();
    return this.withCounts(posts);
  }

  //tag search, newest first. a post matches when every searched tag is part of one of its tags
  //(substring, so "cat" finds #cats too, same as the old client side filter did). tags are one comma
  //separated column (simple-array) so they get split in sql, the leading # stripped and lowercased
  //additionally returns by popularity when asked
  async searchByTags(
    tags: string[],
    sort: SearchSort = 'newest',
    offset = 0,
    limit = SEARCH_PAGE_SIZE,
  ): Promise<{ items: PostResponse[]; hasMore: boolean }> {
    const qb = this.postsRepository
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.author', 'author') //eager doesnt apply to query builders, so gotta send manually
      .limit(limit + 1)
      .offset(offset);
    if (sort === 'popular') {
      qb.orderBy('(SELECT COUNT(*) FROM "like" l WHERE l."postId" = p.id)', 'DESC')
        .addOrderBy('p.createdAt', 'DESC'); //if same likes, newest first
    } else {
      qb.orderBy('p.createdAt', sort === 'oldest' ? 'ASC' : 'DESC');
    }

    tags.forEach((tag, i) => {
      //% and _ are LIKE wildcards, escape them so they match literally
      const escaped = tag.replace(/[\\%_]/g, (c) => `\\${c}`);
      qb.andWhere(
        `EXISTS (SELECT 1 FROM unnest(string_to_array(p.tags, ',')) AS t WHERE lower(ltrim(t, '#')) LIKE :tag${i})`,
        { [`tag${i}`]: `%${escaped}%` },
      );
    });
    const posts = await qb.getMany();
    const hasMore = posts.length > limit;
    return { items: await this.withCounts(posts.slice(0, limit)), hasMore };

  }

  //likes/reblogs/comments counts for a list of posts, one grouped query each
  private async withCounts(posts: Post[]): Promise<PostResponse[]> {
    const postIds = posts.map((post) => post.id);
    //the count queries are independent so run them at the same time
    const [likeCounts, reblogCounts, commentCounts] = await Promise.all([
      this.likesService.countsForPosts(postIds),
      this.reblogsService.countsForPosts(postIds),
      this.commentsService.countsForPosts(postIds),
    ]);
    return posts.map((post) =>
      this.toResponse(
        post,
        likeCounts.get(post.id) ?? 0,
        reblogCounts.get(post.id) ?? 0,
        commentCounts.get(post.id) ?? 0,
      ),
    );
  }

  //same shape as one entry of findAll, the counts are the same grouped queries just for 1 id
  async findOne(postId: string): Promise<PostResponse> {
    const post = await this.postsRepository.findOne({ where: { id: postId } });
    if (!post) {
      throw new NotFoundException('post not found');
    }
    const [likeCounts, reblogCounts, commentCounts] = await Promise.all([
      this.likesService.countsForPosts([postId]),
      this.reblogsService.countsForPosts([postId]),
      this.commentsService.countsForPosts([postId]),
    ]);
    return this.toResponse(
      post,
      likeCounts.get(postId) ?? 0,
      reblogCounts.get(postId) ?? 0,
      commentCounts.get(postId) ?? 0,
    );
  }

  async remove(postId: string, userId: string): Promise<void> {
    const post = await this.postsRepository.findOne({ where: { id: postId } });

    if (!post) {
      throw new NotFoundException('post not found');
    }

    if (post.author.id !== userId && !(await this.usersService.isStaff(userId))) {
      throw new ForbiddenException('not your post');
    }
    const imageUrl = post.imageUrl; //grab it before remove() touches the entity
    const authorId = post.author.id; //same reason
    await this.postsRepository.remove(post);
    await deleteUpload(imageUrl); //post is gone from the db first, then its file

    //postId from the param, not post.id: typeorm's remove() clears the id on the entity it removed
    this.realtime.emitToAll('post:deleted', { postId });
    this.notifications.notify(authorId, userId, NotificationType.POST_REMOVED); //no postId: post is gone, its notifications cascade with it
  }
}
