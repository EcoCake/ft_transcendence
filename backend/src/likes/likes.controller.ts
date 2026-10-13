import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  ParseUUIDPipe,
  UseGuards,
  Req,
} from '@nestjs/common';
import { LikesService } from './likes.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { RequestWithUser } from '../auth/jwt-auth.guard';

@Controller('posts')
export class LikesController {
  constructor(private likesService: LikesService) {}

  //GET /api/posts/liked, ids of every post the logged in user liked so the feed
  //can show the heart filled in on load. no :id route on GET so no collision
  @UseGuards(JwtAuthGuard)
  @Get('liked')
  async likedByMe(@Req() req: RequestWithUser) {
    return this.likesService.likedPostIds(req.user.sub);
  }

  //ParseUUIDPipe so a junk id is a 400 instead of postgres throwing on the uuid cast (500)
  @UseGuards(JwtAuthGuard)
  @Post(':id/like')
  async like(
    @Param('id', ParseUUIDPipe) postId: string,
    @Req() req: RequestWithUser,
  ) {
    return this.likesService.like(postId, req.user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id/like')
  async unlike(
    @Param('id', ParseUUIDPipe) postId: string,
    @Req() req: RequestWithUser,
  ) {
    return this.likesService.unlike(postId, req.user.sub);
  }
}
