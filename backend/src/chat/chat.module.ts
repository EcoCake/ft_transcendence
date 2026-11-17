import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Conversation } from './conversation.entity';
import { Message } from './message.entity';
import { ChatService } from './chat.service';
import { ChatController } from './chat.controller';
import { AuthModule } from '../auth/auth.module';
import { UsersModule } from '../users/users.module';
import { FollowsModule } from '../follows/follows.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { BlocksModule } from '../blocks/blocks.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Conversation, Message]),
    AuthModule, //JwtAuthGuard
    UsersModule, //look up sender/recipient
    FollowsModule, //mutual follow check, inbox vs requests
    RealtimeModule, //push messages/read/accept live to both users rooms
    BlocksModule, //no messages while either one blocked the other
  ],
  controllers: [ChatController],
  providers: [ChatService],
})
export class ChatModule {}
