import { Controller, Post, Delete, Param, UseGuards, Req } from '@nestjs/common';
import { LikesService } from './likes.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { RequestWithUser } from '../auth/jwt-auth.guard';

@Controller('posts')
export class LikesController {
	constructor(private likesService: LikesService) {}

	@UseGuards(JwtAuthGuard)
	@Post(':id/like')
	async like(@Param('id') postId: string, @Req() req: RequestWithUser) {
		return this.likesService.like(postId, req.user.sub);
	}

	@UseGuards(JwtAuthGuard)
	@Delete(':id/like')
	async unlike(@Param('id') postId: string, @Req() req: RequestWithUser) {
		return this.likesService.unlike(postId, req.user.sub);
	}
}