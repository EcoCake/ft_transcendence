import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';

//if click cancel github will send error=access_denied and no data
export class GithubCallbackDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  code?: string;

  @IsOptional()
  @Matches(/^[0-9a-f]{32}$/) //exactly what randomBytes(16).toString('hex') makes
  state?: string;

  //github also sends these, they must be listed or forbidNonWhitelisted rejects the whole request
  @IsOptional() @IsString() iss?: string;
  @IsOptional() @IsString() error?: string;
  @IsOptional() @IsString() error_description?: string;
  @IsOptional() @IsString() error_uri?: string;
}
