import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(160)
  bio?: string;

  //avatarUrl/bannerUrl only set by the upload endpoints (POST me/avatar, me/banner), never by hand

  @IsOptional()
  @IsString()
  @MaxLength(20)
  displayName?: string;
}