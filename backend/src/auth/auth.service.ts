import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs'; //diff writing cuz we bcrypt doesnt export named things, import whole library
import { UsersService } from '../users/users.service';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async register(username: string, email: string, password: string) {
    const hashedPassword = await bcrypt.hash(password, 10); //makes hash, promise built into bcrypt func

    const user = await this.usersService.create({
      username,
      email,
      password: hashedPassword,
    });

    return user;
  }

  async validateUser(email: string, password: string){
    const user = await this.usersService.findByEmail(email); //returns null if cant find

    if (!user)
      throw new UnauthorizedException('invalid email or password'); //not specifing for safety

    const passMatch = await bcrypt.compare(password, user.password); //bcrypt hashes given passw and comps, rets true or false. never unhash always rehash

    if (!passMatch){
      throw new UnauthorizedException('invalid email or password');
    }
    return user;
  }

  async login(email: string, password: string){
    const user = await this.validateUser(email, password);

    const payload = { sub: user.id, email: user.email, role: user.role }; //sub = subject
    const token = this.jwtService.sign(payload);

    return { access_token: token };
  }
}

