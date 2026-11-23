import { Controller, Delete, Get, Param, ParseUUIDPipe, UseGuards, Req, Post } from '@nestjs/common';
import { FollowsService } from './follows.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { RequestWithUser } from '../auth/jwt-auth.guard';

@Controller('follows')
export class FollowsController {
	constructor(private followsService: FollowsService) {}

	@UseGuards(JwtAuthGuard)
	@Post(':userId')
	async follow(@Param('userId', ParseUUIDPipe) userId: string, @Req() req: RequestWithUser) {
		return this.followsService.follow(req.user.sub, userId);
	}

	@UseGuards(JwtAuthGuard)
	@Delete(':userId')
	async unfollow(@Param('userId', ParseUUIDPipe) userId: string, @Req() req: RequestWithUser) {
		return this.followsService.unfollow(req.user.sub, userId);
	}

	@UseGuards(JwtAuthGuard)
	@Delete('followers/:userId')
	async removeFollower(@Param('userId', ParseUUIDPipe) userId: string, @Req() req: RequestWithUser) {
		return this.followsService.unfollow(userId, req.user.sub); //swapped: they stop following
	}

	@Get(':userId/followers')
	async findFollowers(@Param('userId', ParseUUIDPipe) userId: string) {
		return this.followsService.findFollowers(userId);
	}

	@Get(':userId/following')
	async findFollowing(@Param('userId', ParseUUIDPipe) userId: string) {
		return this.followsService.findFollowing(userId);
	}
}