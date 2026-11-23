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

  //trim first so "  " counts as empty, then controller will refuse empty text on non photo post
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString() //can b empty cuz of photo posts
  @MaxLength(500)
  content: string;

  //with a file the post comes as FormData, where 1 tag arrives as plain text and 2+ as a list: always make it a list
  @Transform(({ value }) => (typeof value === 'string' ? [value] : value))
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(5) //max 5 tags
  @MaxLength(24, { each: true }) //each tag auto trimmed to 24 chars on the frontend, mirrored here
  tags?: string[];

  @IsOptional()
  @IsEnum(PostType)
  type?: PostType;

  //only checked for their own post type: a link post must have a linkUrl, a quote post must have a quoteAttribution, other posts skip them

  @ValidateIf((dto: CreatePostDto) => dto.type === PostType.LINK)
  @IsString()
  @IsNotEmpty()
  linkUrl?: string;

  //dropped validateif so it works w/o attribution since whole job was to check attr field
  @IsOptional()
  @IsString()
  @MaxLength(500)
  quoteAttribution?: string;
}
