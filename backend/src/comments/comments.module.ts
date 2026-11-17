import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Comment } from './comment.entity';
import { Post } from '../posts/post.entity';
import { CommentsService } from './comments.service';
import { CommentsController } from './comments.controller'
import { UsersModule } from '../users/users.module';
import { AuthModule } from '../auth/auth.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { BlocksModule } from '../blocks/blocks.module';

@Module({
	imports: [TypeOrmModule.forFeature([Comment, Post]), UsersModule, AuthModule, RealtimeModule, NotificationsModule, BlocksModule], //RealtimeModule to announce comments live, NotificationsModule to tell the post author
	providers: [CommentsService],
	controllers: [CommentsController],
	exports: [CommentsService], //posts uses it for the comment counts in the feed
})
export class CommentsModule {}