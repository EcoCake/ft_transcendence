import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Follow } from './follow.entity';
import { FollowsService } from './follows.service';
import { FollowsController } from './follows.controller';
import { UsersModule } from '../users/users.module';
import { AuthModule } from '../auth/auth.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
	imports: [TypeOrmModule.forFeature([Follow]), UsersModule, AuthModule, NotificationsModule],
	controllers: [FollowsController],
	providers: [FollowsService],
})
export class FollowsModule {}