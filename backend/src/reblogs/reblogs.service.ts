import { Injectable, BadRequestException, ConflictException, NotFoundException, Logger, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Reblog } from './reblog.entity';
import { Post } from '../posts/post.entity';
import { User } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/notification.entity';
import { BlocksService } from '../blocks/blocks.service';

export interface PublicUser {
	id: string;
	username: string;
	displayName: string;
	avatar?: string;
}

export interface PublicPost {
	id: 				string;
	content: 			string;
	tags: 				string[];
	type: 				string;
	imageUrl: 			string | null;
	linkUrl:			string | null;
	quoteAttribution:	string | null;
	author: 			PublicUser;
	createdAt: 			Date;
}

export interface PublicReblog {
	id: string;
	user: PublicUser;
	post: PublicPost;
	createdAt: Date;
}

@Injectable()
export class ReblogsService {
	constructor(
		@InjectRepository(Reblog)
		private reblogsRepository: Repository<Reblog>,
		@InjectRepository(Post)
		private postsRepository: Repository<Post>,
		private usersService: UsersService,
		private realtime: RealtimeGateway,
		private notifications: NotificationsService,
		private blocksService: BlocksService,
	) {}

	private readonly logger = new Logger(ReblogsService.name);

	//same as LikesService.announceLike, db first, socket second:
	//post:rebloggedByMe -> only the room of the user who clicked, so the button turns green/grey in all THEIR tabs
	//post:reblogs -> everyone, the new TOTAL not +1/-1 so nobody counts twice
	//not awaited by the callers: the reblog already worked, a failed announcement only gets logged
	private async announceReblog(postId: string, userId: string, isReblogged: boolean): Promise<void>
	{
		this.realtime.emitToUser(userId, 'post:rebloggedByMe', { postId, isReblogged });
		const reblogsCount = await this.reblogsRepository.count({
			where: { post: { id: postId } },
		});
		this.realtime.emitToAll('post:reblogs', { postId, reblogsCount });
	}

	private toPublicUser(user: User): PublicUser {
		return {
			id: user.id,
			username: user.username,
			displayName: user.displayName ?? undefined,
			avatar: user.avatarUrl ?? undefined,
		};
	}

	private toPublicPost(post: Post): PublicPost {
		return {
			id: post.id,
			content: post.content,
			tags: post.tags,
			type: post.type,
			imageUrl: post.imageUrl,
			linkUrl: post.linkUrl,
			quoteAttribution: post.quoteAttribution,
			author: this.toPublicUser(post.author),
			createdAt: post.createdAt,
		};
	}

	private toPublicReblog(reblog: Reblog): PublicReblog {
		return {
			id: reblog.id,
			user: this.toPublicUser(reblog.user),
			post: this.toPublicPost(reblog.post),
			createdAt: reblog.createdAt,
		};
	}

	async reblog(userId: string, postId: string): Promise<PublicReblog> 
	{
		const user = await this.usersService.findById(userId);
		if (!user) {
			throw new NotFoundException('user not found');
		}

		const post = await this.postsRepository.findOne({ where: { id: postId } });
		if (!post) {
			throw new NotFoundException('post not found');
		}

		if (await this.blocksService.isBlockedEitherWay(userId, post.author.id)) {
			throw new ForbiddenException('you cant interact with this user');
		}

		const existing = await this.reblogsRepository.findOne({
			where: { user: { id: userId }, post: { id: postId } }, });
		if (existing) {
			throw new ConflictException('already reblogged this post');
		}

		const reblog = this.reblogsRepository.create({ user, post});
		const saved = await this.reblogsRepository.save(reblog);
		this.announceReblog(postId, userId, true).catch((err) => this.logger.error(err));
		this.notifications.notify(post.author.id, userId, NotificationType.REBLOG, postId);
		return this.toPublicReblog(saved);
	}

	async unreblog(userId: string, postId: string):Promise<void> 
	{
		const existing = await this.reblogsRepository.findOne({
			where: { user: { id: userId }, post: { id: postId } }, });
		if (!existing) {
			throw new NotFoundException('reblog not found');
		}
			await this.reblogsRepository.remove(existing);
		this.announceReblog(postId, userId, false).catch((err) => this.logger.error(err));
		//existing.post is eager (with its eager author) so we know whose notification to take back
		this.notifications.retract(existing.post.author.id, userId, NotificationType.REBLOG, postId);
	}

	async findReblogsOfPost(postId: string): Promise<PublicUser[]> 
	{
		const reblogs = await this.reblogsRepository.find({
			where: { post: {id: postId} },
		});
		return reblogs.map((r) => this.toPublicUser(r.user));
	}

	async findReblogsByUser(userId: string): Promise<PublicPost[]> 
	{
		const reblogs = await this.reblogsRepository.find({
			where: { user: {id: userId} },
		});
		return reblogs.map((r) => this.toPublicPost(r.post));
	}

	//same idea as LikesService.countsForPosts: one grouped query for the whole feed instead of
	//a count per post. posts nobody reblogged arent in the map, callers default to 0
	async countsForPosts(postIds: string[]): Promise<Map<string, number>>
	{
		if (postIds.length === 0) return new Map();
		const rows = await this.reblogsRepository
			.createQueryBuilder('r')
			.select('"r"."postId"', 'postId')
			.addSelect('COUNT(*)', 'count')
			.where('"r"."postId" IN (:...postIds)', { postIds })
			.groupBy('"r"."postId"')
			.getRawMany<{ postId: string; count: string }>(); //pg returns COUNT as a string (bigint)
		return new Map(rows.map((r) => [r.postId, Number(r.count)]));
	}
}