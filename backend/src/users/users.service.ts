import { Injectable } from '@nestjs/common'; //makes injectable decorator available
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity';

@Injectable() //injectable means class can be injected into other classes (for controller and authsrvice)
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,//nest supplies args to contructor by itself. (creates user repo by itself as well)
  ) {}

  async findByEmail(email: string): Promise<User | null> { //promise returns either user or null
    return this.usersRepository.findOne({ where: { email: email.toLowerCase().trim() } });
  }

  async findById(id: string): Promise<User | null> { //used by posts.service to check authorId is real see explain.txt
    return this.usersRepository.findOne({ where: { id } });
  }

  async create(userData: Partial<User>): Promise<User> { //accepts obj with some of users fields since id not set by us
    if (userData.email) {
      userData.email = userData.email.toLowerCase().trim();
    }
    const user = this.usersRepository.create(userData); //creates user, next line saves in db and returns saved row with autogenereated fields filled
    return this.usersRepository.save(user);
  }
}