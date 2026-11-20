import { Controller, Delete, Get, Param, ParseUUIDPipe, UseGuards, Req, Post, Body } from '@nestjs/common';
import { CommentsService } from './comments.service';
import { CreateCommentDto } from './dto/create-comment.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { RequestWithUser } from '../auth/jwt-auth.guard';
import { Throttle } from '@nestjs/throttler';

@Controller('posts')
export class CommentsController {
	constructor(private commentsService: CommentsService) {}

	@UseGuards(JwtAuthGuard)
	@Throttle({ default: { limit: 10, ttl: 60000 } }) //10 comments per min, against spam
	@Post(':id/comments')
	async create (
		@Param('id', ParseUUIDPipe) postId: string,
		@Body() dto: CreateCommentDto,
		@Req() req: RequestWithUser,
	) { return this.commentsService.create(postId, req.user.sub, dto.content); }

	@Get(':id/comments')
	async findAll(@Param('id', ParseUUIDPipe) postId: string) {
		return this.commentsService.findAllForPost(postId);
	}

	@UseGuards(JwtAuthGuard)
	@Delete('comments/:commentId')
	async remove(@Param('commentId', ParseUUIDPipe) commentId: string, @Req() req: RequestWithUser) {
		await this.commentsService.remove(commentId, req.user.sub);
		return { message: 'comment deleted' };
	}
}