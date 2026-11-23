import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { User, UserRole } from '../users/user.entity';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { UpdateProfileDto } from '../users/dto/update-profile.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/notification.entity';

//role changes + user deletion, here and not in UsersService because RealtimeModule already imports
//UsersModule, so UsersService pulling in the gateway would be a circular import
@Injectable()
export class AdminService {
  constructor(
    private usersService: UsersService,
    private realtime: RealtimeGateway,
    private notifications: NotificationsService,
  ) {}



  //pre-this other admins could take out the seeded one
  private isRootAdmin(user: User): boolean {
    return user.username === process.env.ADMIN_USERNAME;
  }


  //who can do what:
  //admin -> any role on anyone (user/mod/admin), except themselves
  //mod   -> can only make a plain user a mod. cant demote other mods or touch admins
  async changeRole(
    actorId: string,
    targetId: string,
    role: UserRole,
  ): Promise<User> {
    if (actorId === targetId) {
      throw new BadRequestException('you cant change your own role');
    }
    const [actor, target] = await Promise.all([
      this.usersService.findById(actorId),
      this.usersService.findById(targetId),
    ]);
    if (!target) {
      throw new NotFoundException('user not found');
    }
    if (this.isRootAdmin(target)){
      throw new ForbiddenException('the main admin is untouchable');
    }
    //RolesGuard already let only mods/admins in, actor is fresh from the db there too
    if (actor?.role !== UserRole.ADMIN) {
      if (target.role !== UserRole.USER || role !== UserRole.MOD) {
        throw new ForbiddenException(
          'moderators can only make users moderators',
        );
      }
    }
    if (target.role === role) {
      return target; //nothing to do, dont spam everyone with an event
    }
    const saved = await this.usersService.setRole(targetId, role);
    //everyone: the shield/sword next to their name changes on every open feed.
    //their own tabs use it to show/hide the staff buttons without a reload
    this.realtime.emitToAll('user:role', { userId: targetId, role });
    this.notifications.notify(targetId, actorId, NotificationType.ROLE_CHANGED);
    return saved;
  }

  //admin fixes someones display name / bio (inappropriate content). an empty display name is ignored instead of
  //saved, the name everywhere falls back to displayName ?? username and "" would show up as a blank name
  async updateUser(actorId: string, targetId: string, dto: UpdateProfileDto): Promise<User> {

    const target = await this.usersService.findById(targetId);
    if (!target) {
      throw new NotFoundException('user not found');
    }
    if (this.isRootAdmin(target)) {
      throw new ForbiddenException('the main admin cant be changed');
    }

    const displayName = dto.displayName?.trim();
    const saved = await this.usersService.updateProf(targetId, {
      displayName: displayName || undefined,
      bio: dto.bio?.trim(),
    });
    //open feeds and profiles swap in the new name/bio without a reload (same shape the feed shows)
    this.realtime.emitToAll('user:profile', {
      userId: saved.id,
      name: saved.displayName ?? saved.username,
      bio: saved.bio ?? null,
    });
    this.notifications.notify(targetId, actorId, NotificationType.PROFILE_EDITED);
    return saved;
  }

  async removeUser(actorId: string, targetId: string): Promise<void> {
    if (actorId === targetId) {
      throw new BadRequestException('you cant delete your own account here');
    }

    const target = await this.usersService.findById(targetId);
    if (!target) {
      throw new NotFoundException('user not found');
    }
    if (this.isRootAdmin(target)) {
      throw new ForbiddenException('the main admin is eternal');
    }

    await this.usersService.remove(targetId);
    //cascade took their posts/comments with them, open feeds drop those without a refresh
    this.realtime.emitToAll('user:deleted', { userId: targetId });
    this.realtime.disconnectUser(targetId); //their open tabs go to the login page
  }
}
