import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { UsersModule } from '../users/users.module';
import { RealtimeGateway } from './realtime.gateway';
import { PresenceService } from './presence.service';

@Module({
  imports: [AuthModule, UsersModule], //AuthModule for JwtService (cookie check on connect) UsersModule to save isOnline
  providers: [RealtimeGateway, PresenceService], //gateways are providers not controllers
  exports: [RealtimeGateway, PresenceService], //so posts/follows/etc can import RealtimeModule and push live events
})
export class RealtimeModule {}
