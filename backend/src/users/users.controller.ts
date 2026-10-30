import { Controller, Get, Param, NotFoundException } from '@nestjs/common';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
	constructor(private usersService: UsersService) {}

	@Get(':username')
	async getByUsername(@Param('username') username: string) {
		const user = await this.usersService.findByUser(username);

		if (!user) {
			throw new NotFoundException('user not found');
		}

		return {
			id: user.id,
			name: user.displayName ?? user.username,
			username: user.username,
			bio: user.bio,
			avatar: user.avatarUrl ?? undefined,
			banner: user.bannerUrl ?? undefined,
			isOnline: user.isOnline,
			createdAt: user.createdAt,
		};
	}
}