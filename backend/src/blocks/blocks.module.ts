import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Block } from './block.entity';
import { BlocksService } from './blocks.service';
import { BlocksController } from './blocks.controller';
import { AuthModule } from '../auth/auth.module';
import { UsersModule } from '../users/users.module';
import { RealtimeModule } from '../realtime/realtime.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Block]),
    AuthModule, //JwtAuthGuard
    UsersModule, //does the user exist
    RealtimeModule, //block:changed to both users
  ],
  controllers: [BlocksController],
  providers: [BlocksService],
  exports: [BlocksService], //chat checks blocks before sending
})
export class BlocksModule {}
