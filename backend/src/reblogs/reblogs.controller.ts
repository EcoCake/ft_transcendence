import { Controller, Delete, Get, Param, ParseUUIDPipe, UseGuards, Req, Post } from '@nestjs/common';
import { ReblogsService } from './reblogs.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { RequestWithUser } from '../auth/jwt-auth.guard';

@Controller('reblogs')
export class ReblogsController {
	constructor(private reblogsService: ReblogsService) {}

	@UseGuards(JwtAuthGuard)
	@Post(':postId')
	async reblog(@Param('postId', ParseUUIDPipe) postId: string, @Req() req: RequestWithUser) {
		return this.reblogsService.reblog(req.user.sub, postId);
	}

	@UseGuards(JwtAuthGuard)
	@Delete(':postId')
	async unreblog(@Param('postId', ParseUUIDPipe) postId: string, @Req() req: RequestWithUser) {
		return this.reblogsService.unreblog(req.user.sub, postId);
	}

	@Get(':postId/reblogs')
	async findReblogsOfPost(@Param('postId', ParseUUIDPipe) postId: string) {
		return this.reblogsService.findReblogsOfPost(postId);
	}

	@Get('user/:userId') //to tell shape /user else GET/reblogs/:smth twice collides
	async findReblogsByUser(@Param('userId', ParseUUIDPipe) userId: string) {
		return this.reblogsService.findReblogsByUser(userId);
	}
}