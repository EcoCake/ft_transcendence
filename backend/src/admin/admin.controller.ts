import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { RequestWithUser } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { UserRole } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { UpdateProfileDto } from '../users/dto/update-profile.dto';
import { ChangeRoleDto } from './dto/change-role.dto';
import { AdminService } from './admin.service';

@Controller('admin/users')
@UseGuards(JwtAuthGuard, RolesGuard) //order important: JwtAuthGuard fills req.user, RolesGuard reads it
@Roles(UserRole.ADMIN) //on the class so every route below is admin only
export class AdminController {
  constructor(
    private usersService: UsersService,
    private adminService: AdminService,
  ) {}

  @Get()
  async findAll() {
    return this.usersService.findAll();
  }

  @Get(':id')
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    const user = await this.usersService.findById(id);
    if (!user) {
      throw new NotFoundException('user not found');
    }
    return user;
  }

  @Patch(':id')
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateProfileDto, @Req() req: RequestWithUser) {
    return this.adminService.updateUser(req.user.sub, id, dto); //to fix bio and displayName if inappropriate
  }

  //mods get in here too (overrides the class level @Roles), AdminService decides what they may set
  @Patch(':id/role')
  @Roles(UserRole.ADMIN, UserRole.MOD)
  async changeRole(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangeRoleDto,
    @Req() req: RequestWithUser,
  ) {
    return this.adminService.changeRole(req.user.sub, id, dto.role);
  }

  @Delete(':id')
  async remove(@Param('id', ParseUUIDPipe) id: string, @Req() req: RequestWithUser) {
    await this.adminService.removeUser(req.user.sub, id);
    return { message: 'user deleted' };
  }
}
