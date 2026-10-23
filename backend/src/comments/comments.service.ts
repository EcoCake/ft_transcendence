import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Comment } from './comment.entity';
import { Post } from '../posts/post.entity';
import { UsersService } from '../users/users.service';
import type { PublicAuthor } from '../posts/posts.service';
import { User } from '../users/user.entity';

export type CommentResponse = { //same thing as in posts, w 2 funcs at bottom. else was leaking sensitive data
	id: string;
	author: PublicAuthor;
	content: string;
	createdAt: Date;
	updatedAt: Date;
}

@Injectable()
export class CommentsService {
	constructor(
		@InjectRepository(Comment)
		private commentsRepository: Repository<Comment>,
		@InjectRepository(Post)
		private postsRepository: Repository<Post>,
		private usersService: UsersService,
	) {}

	async create(postId: string, authorId: string, content: string): Promise<CommentResponse> {
		const post = await this.postsRepository.findOne({ where: { id: postId }});
		if (!post){
			throw new NotFoundException('post not found');
		}

		const author = await this.usersService.findById(authorId);
		if (!author){
			throw new NotFoundException('author not found');
		}

		const comment = this.commentsRepository.create({ post, author, content });
		const saved = await this.commentsRepository.save(comment);
		return this.toResponse(saved);
	}

	async findAllForPost(postId: string): Promise<CommentResponse[]>{
		const comments = await this.commentsRepository.find({
			where: { post: { id: postId } },
			order: { createdAt: 'ASC' },
		});
		return comments.map((comment) => this.toResponse(comment));
	}

	async remove(commentId: string, userId: string): Promise<void> {
		const comment = await this.commentsRepository.findOne({ where: { id:commentId } });

		if (!comment) {
			throw new NotFoundException('comment not found');
		}

		if (comment.author.id !== userId) {
			throw new ForbiddenException('not your comment');
		}

		await this.commentsRepository.remove(comment);
	}

	private toPublicAuthor(user: User): PublicAuthor {
		return {
		id: user.id,
		name: user.displayName ?? user.username,
		username: user.username,
		avatar: user.avatarUrl ?? undefined,
		isOnline: user.isOnline,
		};
	}

	private toResponse(comment: Comment): CommentResponse {
		return {
		id: comment.id,
		author: this.toPublicAuthor(comment.author),
		content: comment.content,
		createdAt: comment.createdAt,
		updatedAt: comment.updatedAt,
		};
	}
}