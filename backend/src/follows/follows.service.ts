import { Injectable, BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Follow } from './follow.entity';
import { UsersService } from '../users/users.service';
import { User } from '../users/user.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/notification.entity';

//same system as in postservice since eager
export interface PublicUser {
	id: string;
	username: string;
	displayName: string;
	avatar?: string;
}

@Injectable()
export class FollowsService {
	constructor(
		@InjectRepository(Follow)
		private followsRepository: Repository<Follow>,
		private usersService: UsersService,
		private notifications: NotificationsService,
	) {}

	private toPublicUser(user: User): PublicUser {
		return {
			id: user.id,
			username: user.username,
			displayName: user.displayName ?? undefined,
			avatar: user.avatarUrl ?? undefined,
		};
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

		const follow = this.followsRepository.create({follower, followed});
		const saved = await this.followsRepository.save(follow);
		this.notifications.notify(followedId, followerId, NotificationType.FOLLOW);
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
		await this.followsRepository.remove(existing);
		this.notifications.retract(followedId, followerId, NotificationType.FOLLOW);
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
}