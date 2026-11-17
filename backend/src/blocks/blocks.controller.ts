import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { RequestWithUser } from '../auth/jwt-auth.guard';
import { BlocksService } from './blocks.service';

@UseGuards(JwtAuthGuard)
@Controller('blocks')
export class BlocksController {
  constructor(private blocksService: BlocksService) {}

  //GET /api/blocks -> ids of the people I blocked
  @Get()
  list(@Req() req: RequestWithUser) {
    return this.blocksService.blockedByMe(req.user.sub);
  }

  @Post(':userId')
  @HttpCode(204)
  block(
    @Req() req: RequestWithUser,
    @Param('userId', ParseUUIDPipe) userId: string,
  ) {
    return this.blocksService.block(req.user.sub, userId);
  }

  @Delete(':userId')
  @HttpCode(204)
  unblock(
    @Req() req: RequestWithUser,
    @Param('userId', ParseUUIDPipe) userId: string,
  ) {
    return this.blocksService.unblock(req.user.sub, userId);
  }
}
