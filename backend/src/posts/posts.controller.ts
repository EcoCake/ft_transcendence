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
import { UploadCleanupInterceptor } from '../upload-cleanup.interceptor';
import { PostType } from './post.entity';
import { isISO8601 } from 'class-validator'; //format checks for real date since we dont trust url on this one
import { Throttle } from '@nestjs/throttler';

@Controller('posts')
export class PostsController {
  constructor(private postsService: PostsService) {}

  @UseGuards(JwtAuthGuard) //must be logged in, cookie checked and verified here
  @Throttle({ default: { limit: 10, ttl: 60000 } }) //10 posts per min, against spam
  @Post() //POST /api/posts, json for text/link/quote posts, FormData with a "file" for photo posts
  //FileInterceptor checks type + 5MB and saves it (does nothing for json),
  //UploadCleanupInterceptor deletes that file again if the post gets refused for any reason
  @UseInterceptors(FileInterceptor('file', multerConfig), UploadCleanupInterceptor)
  async create(
    @Body() dto: CreatePostDto,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Req() req: RequestWithUser,
  ) {
    //the server writes the link from the file it just saved, the browser never gets to pick one
    const imageUrl = file ? `${UPLOADS_URL_PREFIX}${file.filename}` : undefined;
    const isPhoto = dto.type === PostType.PHOTO;
    const isLink = dto.type === PostType.LINK;

    if (isPhoto && !imageUrl) {
      throw new BadRequestException('photo posts need an image');
    }
    if (!isPhoto && imageUrl) {
      throw new BadRequestException('only photo posts can have an image');
    }
    if (!isPhoto && !isLink && !dto.content) {
      throw new BadRequestException('content should not be empty'); //the isnotempty check from the dto is here now cuz photos can have no text SAME FOR LINKS NOW
    }

    return this.postsService.create(dto, req.user.sub, imageUrl);
  }

  //GET /api/posts?before=<iso date>, newest first, one page + hasMore. no before = the newest page
  @Get()
  async findAll(@Query('before') before?: string) {
    if (before !== undefined && !isISO8601(before)) {
      throw new BadRequestException('before must be an ISO date');
    }
    return this.postsService.findAll(before ? new Date(before) : undefined);
  }

  //GET /api/posts/search?tags=cats,dogs -> posts carrying all those tags, newest first
  @Get('search')
  async search(@Query() query: SearchPostsQuery) {
    return this.postsService.searchByTags(query.tags, query.sort, query.offset);
  }

  //GET /api/posts/user/<id> -> their posts + their reblogs, for the profile page
  @Get('user/:userId')
  async findForProfile(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.postsService.findForProfile(userId);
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
}
