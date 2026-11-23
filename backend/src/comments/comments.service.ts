import { Injectable, Logger, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Comment } from './comment.entity';
import { Post } from '../posts/post.entity';
import { UsersService } from '../users/users.service';
import type { PublicAuthor } from '../posts/posts.service';
import { User } from '../users/user.entity';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/notification.entity';
import { BlocksService } from '../blocks/blocks.service';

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
		private realtime: RealtimeGateway,
		private notifications: NotificationsService,
		private blocksService: BlocksService,
	) {}

	private readonly logger = new Logger(CommentsService.name);

	//db first, socket second, same idea as likes: the new TOTAL goes out with the event so a tab
	//that missed one still ends up with the right count instead of counting +1 twice
	//comment:created carries the comment itself so open comment sections can show it right away
	private async announceCreated(postId: string, comment: CommentResponse): Promise<void> {
		const commentsCount = await this.countForPost(postId);
		this.realtime.emitToAll('comment:created', { postId, comment, commentsCount });
	}

	private async announceDeleted(postId: string, commentId: string): Promise<void> {
		const commentsCount = await this.countForPost(postId);
		this.realtime.emitToAll('comment:deleted', { postId, commentId, commentsCount });
	}

	private countForPost(postId: string): Promise<number> {
		return this.commentsRepository.count({ where: { post: { id: postId } } });
	}

	async create(postId: string, authorId: string, content: string): Promise<CommentResponse> {
		const post = await this.postsRepository.findOne({ where: { id: postId }});
		if (!post){
			throw new NotFoundException('post not found');
		}

		if (await this.blocksService.isBlockedEitherWay(authorId, post.author.id)) {
			throw new ForbiddenException('you cant interact with this user');
		}

		const author = await this.usersService.findById(authorId);
		if (!author){
			throw new NotFoundException('author not found');
		}

		const comment = this.commentsRepository.create({ post, author, content });
		const saved = await this.commentsRepository.save(comment);
		const response = this.toResponse(saved);
		//not awaited: the comment is saved, a failed announcement only gets logged
		this.announceCreated(postId, response).catch((err) => this.logger.error(err));
		this.notifications.notify(post.author.id, authorId, NotificationType.COMMENT, postId); //post.author is eager, never throws
		return response;
	}

	async findAllForPost(postId: string): Promise<CommentResponse[]>{
		const comments = await this.commentsRepository.find({
			where: { post: { id: postId } },
			order: { createdAt: 'ASC' },
		});
		return comments.map((comment) => this.toResponse(comment));
	}

	async remove(commentId: string, userId: string): Promise<void> {
		const comment = await this.commentsRepository.findOne({ where: { id:commentId }, relations: { post: true } }); //post too, to tell everyone which post lost a comment

		if (!comment) {
			throw new NotFoundException('comment not found');
		}

		if (comment.author.id !== userId && !(await this.usersService.isStaff(userId))) {
			throw new ForbiddenException('not your comment');
		}

		const postId = comment.post.id;
		const commenterId = comment.author.id;
		const postAuthorId = comment.post.author.id; //post.author is eager so it came along with relations.post
		await this.commentsRepository.remove(comment);
		//commentId from the param, typeorm's remove() clears the id on the entity
		this.announceDeleted(postId, commentId).catch((err) => this.logger.error(err));
		this.retractCommentNotification(postAuthorId, commenterId, postId).catch((err) => this.logger.error(err));
		this.notifications.notify(commenterId, userId, NotificationType.COMMENT_REMOVED, postId); //skipped when you delete your own 
	}

	//the notification is per person per post, not per comment: only take it back once they have
	//no comment left on that post. deleting 1 of their 3 comments shouldnt wipe "x commented"
	private async retractCommentNotification(postAuthorId: string, commenterId: string, postId: string): Promise<void> {
		const stillHasComments = await this.commentsRepository.exists({
			where: { post: { id: postId }, author: { id: commenterId } },
		});
		if (!stillHasComments) {
			this.notifications.retract(postAuthorId, commenterId, NotificationType.COMMENT, postId);
		}
	}

	//one grouped query for the whole feed, same as likes/reblogs. posts with no comments arent in the map
	async countsForPosts(postIds: string[]): Promise<Map<string, number>> {
		if (postIds.length === 0) return new Map();
		const rows = await this.commentsRepository
			.createQueryBuilder('c')
			.select('"c"."postId"', 'postId')
			.addSelect('COUNT(*)', 'count')
			.where('"c"."postId" IN (:...postIds)', { postIds })
			.groupBy('"c"."postId"')
			.getRawMany<{ postId: string; count: string }>(); //pg COUNT comes back as a string
		return new Map(rows.map((r) => [r.postId, Number(r.count)]));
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