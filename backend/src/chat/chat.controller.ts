import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { RequestWithUser } from '../auth/jwt-auth.guard';
import { ChatService } from './chat.service';
import {
  ListConversationsQuery,
  ListMessagesQuery,
  SendMessageDto,
  StartConversationDto,
} from './dto/chat.dto';

//sending goes over http like everything else (dto validation, guard, throttling for free),
//the socket is only used to push the result to both users live
@UseGuards(JwtAuthGuard) //every chat route needs a session
@Controller('conversations')
export class ChatController {
  constructor(private chatService: ChatService) {}

  @Get()
  list(@Req() req: RequestWithUser, @Query() query: ListConversationsQuery) {
    return this.chatService.list(req.user.sub, query.box ?? 'inbox');
  }

  //declared before :id so "unread-count" isnt read as a conversation id
  @Get('unread-count')
  unreadCount(@Req() req: RequestWithUser) {
    return this.chatService.unreadCounts(req.user.sub);
  }

  //find or create, the "Message" button on a profile calls this then opens the conversation
  @Post()
  start(@Req() req: RequestWithUser, @Body() dto: StartConversationDto) {
    return this.chatService.start(req.user.sub, dto.userId);
  }

  @Get(':id')
  findOne(@Req() req: RequestWithUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.chatService.findOne(req.user.sub, id);
  }

  @Get(':id/messages')
  messages(
    @Req() req: RequestWithUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: ListMessagesQuery,
  ) {
    return this.chatService.messages(req.user.sub, id, query.before);
  }

  @Throttle({ default: { limit: 40, ttl: 10000 } }) //40 messages per 10s, against spam scripts
  @Post(':id/messages')
  send(
    @Req() req: RequestWithUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SendMessageDto,
  ) {
    return this.chatService.send(req.user.sub, id, dto.content);
  }

  @Patch(':id/read')
  @HttpCode(204)
  markRead(
    @Req() req: RequestWithUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.chatService.markRead(req.user.sub, id);
  }

  @Post(':id/accept')
  accept(@Req() req: RequestWithUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.chatService.accept(req.user.sub, id);
  }

  //decline a message request (silently, see ChatService.decline), only works on requests sent to you
  @Delete(':id')
  @HttpCode(204)
  decline(@Req() req: RequestWithUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.chatService.decline(req.user.sub, id);
  }
}
