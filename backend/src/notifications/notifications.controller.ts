import {
  Controller,
  Get,
  Patch,
  Param,
  ParseUUIDPipe,
  UseGuards,
  Req,
} from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { RequestWithUser } from '../auth/jwt-auth.guard';

//no POST: notifications are only created by the backend itself (likes/reblogs/follows)
@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private notificationsService: NotificationsService) {}

  //GET /api/notifications, newest first + how many are unread for the bell badge
  @Get()
  async findMine(@Req() req: RequestWithUser) {
    return this.notificationsService.findForUser(req.user.sub);
  }

  @Patch('read-all')
  async markAllRead(@Req() req: RequestWithUser) {
    return this.notificationsService.markAllRead(req.user.sub);
  }

  @Patch(':id/read')
  async markRead(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: RequestWithUser,
  ) {
    return this.notificationsService.markRead(req.user.sub, id);
  }
}
