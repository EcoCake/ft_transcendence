import { IsEnum } from 'class-validator';
import { UserRole } from '../../users/user.entity';

export class ChangeRoleDto {
  @IsEnum(UserRole) //rejects anything else than our defined user,mod,admin
  role: UserRole;
}