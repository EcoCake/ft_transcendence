import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { PostsModule } from './posts/posts.module';
import { FollowsModule } from './follows/follows.module';
import { ReblogsModule } from './reblogs/reblogs.module';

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
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}