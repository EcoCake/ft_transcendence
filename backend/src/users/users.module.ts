import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './user.entity';

@Module({ //repository is object typeorm gives out to each entity
  imports: [TypeOrmModule.forFeature([User])], //regoisters user entity in this module & makes its repo be available anywahere in usersmodule
  exports: [TypeOrmModule], // lets other modules (like auth) use the User repository, needed for auth module later
})
export class UsersModule {}