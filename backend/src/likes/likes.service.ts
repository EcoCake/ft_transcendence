import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { Like } from './like.entity';
import { Post } from '../posts/post.entity';
import { UsersService } from '../users/users.service';

const PG_UNIQUE_VIOLATION = '23505';

@Injectable()
export class LikesService {
  constructor(
    @InjectRepository(Like)
    private likesRepository: Repository<Like>,
    @InjectRepository(Post)
    private postsRepository: Repository<Post>,
    private usersService: UsersService,
  ) {}

  async like(postId: string, userId: string): Promise<{ message: string }> {
    const post = await this.postsRepository.findOne({ where: { id: postId } });
    if (!post) {
      throw new NotFoundException('post not found');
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
    return { message: 'post liked' };
  }

  async unlike(postId: string, userId: string): Promise<{ message: string }> {
    const existing = await this.likesRepository.findOne({
      where: { post: { id: postId }, user: { id: userId } },
    });
    if (!existing) {
      throw new NotFoundException('like not found');
    }

    await this.likesRepository.remove(existing);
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
