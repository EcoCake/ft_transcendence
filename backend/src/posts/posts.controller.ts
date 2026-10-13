import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  ParseUUIDPipe,
  Body,
  UseGuards,
  Req,
} from '@nestjs/common';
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

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: RequestWithUser,
  ) {
    await this.postsService.remove(id, req.user.sub);
    return { message: 'post deleted' };
  }
}
