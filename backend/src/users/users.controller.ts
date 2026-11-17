import { Controller, Get, Param, NotFoundException, Query } from '@nestjs/common';
import { UsersService } from './users.service';
import { SearchUsersQuery } from './dto/search-users.dto';

@Controller('users')
export class UsersController {
	constructor(private usersService: UsersService) {}

	//GET /users?q=ali, public fields only, same as the profile route below
	@Get()
	async search(@Query() query: SearchUsersQuery) {
		const users = await this.usersService.search(query.q);
		return users.map((user) => ({
			id: user.id,
			name: user.displayName ?? user.username,
			username: user.username,
			avatar: user.avatarUrl ?? undefined,
			isOnline: user.isOnline,
			role: user.role,
		}));
	}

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
			role: user.role,
			createdAt: user.createdAt,
		};
	}
}
