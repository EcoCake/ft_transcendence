import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Reblog } from './reblog.entity';
import { Post } from '../posts/post.entity';
import { ReblogsService } from './reblogs.service';
import { ReblogsController } from './reblogs.controller';
import { UsersModule } from '../users/users.module';
import { AuthModule } from '../auth/auth.module';

@Module({ //2 entity in one below, cuz reblogservice injects both repos
	imports: [TypeOrmModule.forFeature([Reblog, Post]), UsersModule, AuthModule],
	controllers: [ReblogsController],
	providers: [ReblogsService],
	exports: [ReblogsService], //posts uses it for reblog counts on the feed
})
export class ReblogsModule {}