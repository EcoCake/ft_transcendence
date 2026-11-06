import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './user.entity';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';

@Module({ //repository is object typeorm gives out to each entity
  imports: [TypeOrmModule.forFeature([User])], //regoisters user entity in this module & makes its repo be available anywahere in usersmodule
  controllers: [UsersController],
  providers: [UsersService], //registered so nest can create UsersService automatically
  exports: [TypeOrmModule, UsersService], // lets other modules (like auth) use the User repository, needed for auth module later
})
export class UsersModule {}