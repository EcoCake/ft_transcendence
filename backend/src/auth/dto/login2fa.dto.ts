import { IsString, IsNotEmpty, Length } from 'class-validator';

export class Login2faDto {
	@IsString()
	@IsNotEmpty()
	tempToken: string;

	@IsString()
	@Length(6, 6)
	code: string;
}