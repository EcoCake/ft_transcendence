import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Post } from './post.entity';
import { PostsService } from './posts.service';
import { PostsController } from './posts.controller';
import { UsersModule } from '../users/users.module';
import { AuthModule } from '../auth/auth.module';
import { LikesModule } from '../likes/likes.module';
import { ReblogsModule } from '../reblogs/reblogs.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { CommentsModule } from '../comments/comments.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Post]),
    UsersModule,
    AuthModule,
    LikesModule,
    ReblogsModule,
    CommentsModule,
    RealtimeModule, //for the gateway to announce new/deleted posts live
  ], //AuthModule so JwtAuthGuard can get a JwtService here
  controllers: [PostsController],
  providers: [PostsService],
})
export class PostsModule {}
