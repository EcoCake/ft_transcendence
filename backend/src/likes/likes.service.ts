import { Injectable, NotFoundException, ConflictException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Like } from './like.entity';
import { Post } from '../posts/post.entity';
import { UsersService } from '../users/users.service';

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

		const like = this.likesRepository.create({ post, user });
		await this.likesRepository.save(like);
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

	async countForPost(postId: string): Promise<number> {
		return this.likesRepository.count({ where: { post: { id: postId } } });
	}
}