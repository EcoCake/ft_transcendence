import {
  BadRequestException,
  Controller,
  DefaultValuePipe,
  Get,
  Patch,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { isISO8601 } from 'class-validator';
import {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  NotificationsService,
} from './notifications.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { RequestWithUser } from '../auth/jwt-auth.guard';

//no POST: notifications are only created by the backend itself (likes/reblogs/follows)
@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private notificationsService: NotificationsService) {}

  //GET /api/notifications?before=<iso date>&limit=20, newest first + unread count for the badge + hasMore
  //no before = the newest page (bell + first page of /notifications)
  @Get()
  async findMine(
    @Req() req: RequestWithUser,
    @Query('before') before?: string,
    @Query('limit', new DefaultValuePipe(DEFAULT_PAGE_SIZE), ParseIntPipe)
    limit = DEFAULT_PAGE_SIZE,
  ) {
    if (before !== undefined && !isISO8601(before)) {
      throw new BadRequestException('before must be an ISO date');
    }
    if (limit < 1 || limit > MAX_PAGE_SIZE) {
      throw new BadRequestException(
        `limit must be between 1 and ${MAX_PAGE_SIZE}`,
      );
    }
    return this.notificationsService.findForUser(
      req.user.sub,
      before ? new Date(before) : undefined,
      limit,
    );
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
