import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  ParseUUIDPipe,
  Body,
  Query,
  UseGuards,
  Req,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { PostsService } from './posts.service';
import { CreatePostDto } from './dto/create-post.dto';
import { SearchPostsQuery } from './dto/search-posts.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { RequestWithUser } from '../auth/jwt-auth.guard';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Express } from 'express';
import { multerConfig, UPLOADS_URL_PREFIX } from '../multer.config';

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

  //GET /api/posts/search?tags=cats,dogs -> posts carrying all those tags, newest first
  @Get('search')
  async search(@Query() query: SearchPostsQuery) {
    return this.postsService.searchByTags(query.tags);
  }

  //GET /api/posts/by-id/:id, one post with its counts (the post page, notifications link there).
  //not plain ':id': this module registers before LikesModule so ':id' would swallow GET /posts/liked,
  //and express 5 cant restrict a param to uuids in the path anymore
  @Get('by-id/:id')
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.postsService.findOne(id);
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
  
  //saves image and hands back link
  @UseGuards(JwtAuthGuard) 
  @Post('upload-image')
  @UseInterceptors(FileInterceptor('file', multerConfig)) //same as ina uth controller, makes file go thru filters
  async uploadPostImage(@UploadedFile() file: Express.Multer.File) {
	  if (!file) 
      throw new BadRequestException('no file uploaded');
	  return { imageUrl: `${UPLOADS_URL_PREFIX}${file.filename}` };
}
}
