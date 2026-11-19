import { Injectable, BadRequestException, ConflictException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Follow } from './follow.entity';
import { UsersService } from '../users/users.service';
import { User, UserRole } from '../users/user.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/notification.entity';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { BlocksService } from '../blocks/blocks.service';

//same system as in postservice since eager
export interface PublicUser {
	id: string;
	username: string;
	displayName: string;
	avatar?: string;
	role: UserRole; //shield/sword in the followers list
}

@Injectable()
export class FollowsService {
	constructor(
		@InjectRepository(Follow)
		private followsRepository: Repository<Follow>,
		private usersService: UsersService,
		private notifications: NotificationsService,
		private realtime: RealtimeGateway,
		private blocksService: BlocksService,
	) {}

	private toPublicUser(user: User): PublicUser {
		return {
			id: user.id,
			username: user.username,
			displayName: user.displayName ?? undefined,
			avatar: user.avatarUrl ?? undefined,
			role: user.role,
		};
	}


	//db first, socket second. ONE event to everyone with both users (public info only, same as the follower lists)
	//every open profile page checks: is it about the user im looking at? followed -> their followers list,
	//follower -> their following list. frontend adds/removes by id so the clicker (already updated
	//optimistically) and their other tabs dont count twice
	private announceFollow(follower: User, followed: User, isFollowing: boolean): void {
		this.realtime.emitToAll('follow:changed', {
			follower: this.toPublicUser(follower),
			followed: this.toPublicUser(followed),
			isFollowing,
		});
	}

	async follow(followerId: string, followedId: string): Promise<{ follower: PublicUser; followed: PublicUser }> 
	{
		if (followerId === followedId) {
			throw new BadRequestException('cannot follow yourself');
		}

		const follower = await this.usersService.findById(followerId);
		const followed = await this.usersService.findById(followedId);

		if (!follower || !followed) {
			throw new NotFoundException('user not found');
		}

		const existing = await this.followsRepository.findOne({
			where: { follower: { id:followerId }, followed: { id: followedId } },
		});
		if (existing) {
			throw new ConflictException('already following this user');
		}

		if (await this.blocksService.isBlockedEitherWay(followerId, followedId)) {
  			throw new ForbiddenException('you cant interact with this user');
		}

		const follow = this.followsRepository.create({follower, followed});
		const saved = await this.followsRepository.save(follow);
		this.notifications.notify(followedId, followerId, NotificationType.FOLLOW);
		this.announceFollow(saved.follower, saved.followed, true);
		return {
			follower: this.toPublicUser(saved.follower),
			followed: this.toPublicUser(saved.followed),
		};
	}

	async unfollow(followerId: string, followedId: string): Promise<void> 
	{
		const existing = await this.followsRepository.findOne({
			where: { follower: { id: followerId }, followed: {id: followedId } },
		});

		if (!existing) {
			throw new NotFoundException('not following this user');
		}
		const { follower, followed } = existing; //eager, grab them before remove() strips the ids
		await this.followsRepository.remove(existing);
		this.notifications.retract(followedId, followerId, NotificationType.FOLLOW);
		this.announceFollow(follower, followed, false);
	}

	async findFollowers(userId: string): Promise<PublicUser[]> 
	{
		const follows = await this.followsRepository.find({
			where: { followed: { id: userId } },
		});
		return follows.map((f) => this.toPublicUser(f.follower)); //array of safe stripped
	}

	async findFollowing(userId: string): Promise<PublicUser[]> 
	{
		const follows = await this.followsRepository.find({
			where: { follower: { id: userId } },
		});
		return follows.map((f) => this.toPublicUser(f.followed)); //array of safe stripped
	}

	//chat uses this: dms between mutuals go straight to the inbox, everyone else lands in requests
	async isMutual(userId: string, otherId: string): Promise<boolean> {
		const mutual = await this.mutualsAmong(userId, [otherId]);
		return mutual.has(otherId);
	}

	//which of otherIds follow userId back AND are followed by them, in one query for a whole inbox
	async mutualsAmong(userId: string, otherIds: string[]): Promise<Set<string>> {
		if (otherIds.length === 0) return new Set();
		const rows = await this.followsRepository
			.createQueryBuilder('f')
			.select('"f"."followedId"', 'otherId')
			.where('"f"."followerId" = :userId', { userId })
			.andWhere('"f"."followedId" IN (:...otherIds)', { otherIds })
			//and the same pair the other way round
			.andWhere((qb) => {
				const back = qb
					.subQuery()
					.select('1')
					.from(Follow, 'b')
					.where('"b"."followerId" = "f"."followedId"')
					.andWhere('"b"."followedId" = :userId')
					.getQuery();
				return `EXISTS ${back}`;
			})
			.getRawMany<{ otherId: string }>();
		return new Set(rows.map((r) => r.otherId));
	}
}