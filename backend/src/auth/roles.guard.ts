import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from './roles.decorator';
import { UsersService } from '../users/users.service';
import { UserRole } from '../users/user.entity';
import type { RequestWithUser } from './jwt-auth.guard';

//always use AFTER JwtAuthGuard, needs req.user to be filled in
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private reflector: Reflector, //reads roles(ROLES_KEY) on that route(see decorator and 5lines below)
    private usersService: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const allowedRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [//needed cuz route can be stricter than controller
      context.getHandler(), //checks route first
      context.getClass(), //then controller
    ]);

    if (!allowedRoles) {
      throw new ForbiddenException('no roles configured for this route');
    }

    const request = context.switchToHttp().getRequest<RequestWithUser>(); //instead of @Req, which unavailable here
    const user = await this.usersService.findById(request.user.sub); //fresh from db cuz token role can be stale

    if (!user || !allowedRoles.includes(user.role)) {
      throw new ForbiddenException('insufficient permissions'); //403
    }
    return true;
  }
}