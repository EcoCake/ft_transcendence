import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Reblog } from './reblog.entity';
import { Post } from '../posts/post.entity';
import { ReblogsService } from './reblogs.service';
import { ReblogsController } from './reblogs.controller';
import { UsersModule } from '../users/users.module';
import { AuthModule } from '../auth/auth.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { BlocksModule } from '../blocks/blocks.module';

@Module({ //2 entity in one below, cuz reblogservice injects both repos
	//RealtimeModule for the gateway, to announce new reblog counts live, NotificationsModule to tell the author
	imports: [TypeOrmModule.forFeature([Reblog, Post]), UsersModule, AuthModule, RealtimeModule, NotificationsModule, BlocksModule],
	controllers: [ReblogsController],
	providers: [ReblogsService],
	exports: [ReblogsService], //posts uses it for reblog counts on the feed
})
export class ReblogsModule {}