import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { UsersService } from '../users/users.service';

export interface JwtPayload {
  sub: string; //user id, matches the payload shape signed in auth.service.ts login()
  email: string;
  role: string;
  exp?: number; //expiry in unix SECONDS added by jwtService.sign because of expiresIn
}

export interface RequestWithUser extends Request {
  user: JwtPayload;
}

//plain guard instead of passport-jwt: all we need is "read the cookie, verify it,
//attach the payload", didnt want to pull in a whole strategy/passport setup for that
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private jwtService: JwtService,
    private usersService: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const token = request.cookies?.access_token;

    if (!token) {
      throw new UnauthorizedException('not logged in');
    }

    try {
      request.user = await this.jwtService.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException('invalid or expired session'); //bad signature or expired, dont say which
    }

    //a valid signature isnt enough: an admin can delete the account while its cookie still has hours left.
    //401 like an expired session, the frontend then logs out and shows "session expired"
    if (!(await this.usersService.exists(request.user.sub))) {
      throw new UnauthorizedException('invalid or expired session');
    }
    return true;
  }
}
