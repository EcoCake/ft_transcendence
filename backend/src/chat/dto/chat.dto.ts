import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { MESSAGE_MAX_LENGTH } from '../message.entity';

export class StartConversationDto {
  @IsUUID()
  userId: string; //who you want to talk to
}

export class SendMessageDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(MESSAGE_MAX_LENGTH)
  content: string;
}

export const INBOX_BOXES = ['inbox', 'requests'] as const;
export type InboxBox = (typeof INBOX_BOXES)[number];

export class ListConversationsQuery {
  @IsOptional()
  @IsIn(INBOX_BOXES)
  box?: InboxBox; //defaults to inbox
}

export class ListMessagesQuery {
  //cursor for "load older": id of the oldest message you already have
  @IsOptional()
  @IsUUID()
  before?: string;
}
