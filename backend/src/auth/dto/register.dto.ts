import { IsEmail, IsString, MinLength, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';

export class RegisterDto {
  @IsString()
  @MinLength(3)
  @MaxLength(20) //might change to 39 for github
  username: string;

  @Transform(({ value }) => value?.toLowerCase()?.trim()) // ?. is optional chaning so it only calls tolower if val isnt null/undef
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;
}