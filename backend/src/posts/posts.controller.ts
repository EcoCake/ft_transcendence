import { Controller, Get, Post, Body, UseGuards, Req } from '@nestjs/common';
import { PostsService } from './posts.service';
import { CreatePostDto } from './dto/create-post.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { RequestWithUser } from '../auth/jwt-auth.guard';

@Controller('posts')
export class PostsController {
  constructor(private postsService: PostsService) {}

  @UseGuards(JwtAuthGuard) //must be logged in, cookie checked and verified here
  @Post() //POST /api/posts
  async create(@Body() dto: CreatePostDto, @Req() req: RequestWithUser) {
    return this.postsService.create(dto, req.user.sub);
  }

  @Get() //GET /api/posts, whole feed for now, no pagination yet
  async findAll() {
    return this.postsService.findAll();
  }
}
