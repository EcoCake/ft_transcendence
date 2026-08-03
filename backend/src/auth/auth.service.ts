import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcryptjs'; //diff writing cuz we bcrypt doesnt export named things, import whole library
import { UsersService } from '../users/users.service';

@Injectable()
export class AuthService {
  constructor(private usersService: UsersService) {}

  async register(username: string, email: string, password: string) {
    const hashedPassword = await bcrypt.hash(password, 10); //makes hash, promise built into bcrypt func

    const user = await this.usersService.create({
      username,
      email,
      password: hashedPassword,
    });

    return user;
  }
}