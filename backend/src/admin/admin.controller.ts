import {
  BadRequestException,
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

@Controller('admin/users')
@UseGuards(JwtAuthGuard, RolesGuard) //order important: JwtAuthGuard fills req.user, RolesGuard reads it
@Roles(UserRole.ADMIN) //on the class so every route below is admin only
export class AdminController {
  constructor(private usersService: UsersService) {}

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
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateProf(id, dto); //to fix bio and displayName if inappropriate
  }

  @Patch(':id/role')
  async changeRole(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangeRoleDto,
    @Req() req: RequestWithUser,
  ) {
    if (id === req.user.sub) {
      throw new BadRequestException('you cant change your own role');
    }
    return this.usersService.setRole(id, dto.role);
  }

  @Delete(':id')
  async remove(@Param('id', ParseUUIDPipe) id: string, @Req() req: RequestWithUser) {
    if (id === req.user.sub) {
      throw new BadRequestException('you cant delete your own account here');
    }
    await this.usersService.remove(id);
    return { message: 'user deleted' };
  }
}