import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { AuthModule } from '../auth/auth.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';

@Module({
  imports: [UsersModule, AuthModule, RealtimeModule], //RealtimeModule: role changes/deletions go out live
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}