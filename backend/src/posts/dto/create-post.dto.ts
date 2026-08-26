import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsArray,
  ArrayMaxSize,
  MaxLength,
  IsEnum,
  ValidateIf,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { PostType } from '../post.entity';

export class CreatePostDto {
  //no authorId here anymore that used to be trusted straight from the request body which
  //meant anyone could post as anyone the author now comes from JwtAuthGuard/req.user instead
  //see posts.controller.ts

  //trim first: IsNotEmpty alone only rejects "", "   " would still get thru since
  //its not === '' until trimmed (same trim-then-validate pattern as email in login/register dto)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  content: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(5) //max 5 tags
  @MaxLength(24, { each: true }) //each tag auto trimmed to 24 chars on the frontend, mirrored here
  tags?: string[];

  @IsOptional()
  @IsEnum(PostType)
  type?: PostType;

  //each of these is only required when its matching type is set so a text post
  //doesnt need an imageUrl and a photo post cant skip it
  @ValidateIf((dto: CreatePostDto) => dto.type === PostType.PHOTO)
  @IsString()
  @IsNotEmpty()
  imageUrl?: string;

  @ValidateIf((dto: CreatePostDto) => dto.type === PostType.LINK)
  @IsString()
  @IsNotEmpty()
  linkUrl?: string;

  @ValidateIf((dto: CreatePostDto) => dto.type === PostType.QUOTE)
  @IsString()
  @IsNotEmpty()
  quoteAttribution?: string;
}
