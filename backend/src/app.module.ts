import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { PostsModule } from './posts/posts.module';
import { FollowsModule } from './follows/follows.module';
import { ReblogsModule } from './reblogs/reblogs.module';
import { LikesModule } from './likes/likes.module';
import { CommentsModule } from './comments/comments.module';
import { RealtimeModule } from './realtime/realtime.module';
import { NotificationsModule } from './notifications/notifications.module';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { AdminModule } from './admin/admin.module';
import { ChatModule } from './chat/chat.module';
import { BlocksModule } from './blocks/blocks.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL,
      autoLoadEntities: true,
      synchronize: true, // fine for dev, never in production
    }),
    UsersModule,
    AuthModule,
    PostsModule,
    FollowsModule,
    ReblogsModule,
    LikesModule,
    CommentsModule,
    RealtimeModule,
    NotificationsModule,
    AdminModule,
    ChatModule,
    BlocksModule,
    ThrottlerModule.forRoot([{ //default rate limit rule
      ttl: 60000, //60sec in millisec
      limit: 100, //100 req per ip per window as default, 10 was too low for feed + strictmode double fetches. sensitive routes get stricter @Throttle
    }]),
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
