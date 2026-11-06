import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../users/user.entity';

export const ROLES_KEY = 'roles'; //what Roles is stored under/called as
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles); //writes/sets Roles on the route