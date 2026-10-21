import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Notification } from './notification.entity';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { AuthModule } from '../auth/auth.module';
import { RealtimeModule } from '../realtime/realtime.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Notification]),
    AuthModule, //JwtAuthGuard
    RealtimeModule, //to push new/deleted/read notifications to the users own room
  ],
  providers: [NotificationsService],
  controllers: [NotificationsController],
  exports: [NotificationsService], //likes, reblogs and follows call notify/retract
})
export class NotificationsModule {}
