import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';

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
  constructor(private jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const token = request.cookies?.access_token;

    if (!token) {
      throw new UnauthorizedException('not logged in');
    }

    try {
      request.user = await this.jwtService.verifyAsync<JwtPayload>(token);
      return true;
    } catch {
      throw new UnauthorizedException('invalid or expired session'); //bad signature or expired, dont say which
    }
  }
}
