import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Follow } from './follow.entity';
import { FollowsService } from './follows.service';
import { FollowsController } from './follows.controller';
import { UsersModule } from '../users/users.module';
import { AuthModule } from '../auth/auth.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { BlocksModule } from '../blocks/blocks.module';

@Module({
	imports: [TypeOrmModule.forFeature([Follow]), UsersModule, AuthModule, NotificationsModule, RealtimeModule, BlocksModule],
	controllers: [FollowsController],
	providers: [FollowsService],
	exports: [FollowsService], //chat checks mutual follows to sort dms into inbox vs requests
})
export class FollowsModule {}