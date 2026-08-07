import { Controller, Post, Body } from '@nestjs/common'; //make class controller obv, marking method as handling post req, marking param as read from req body
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';


@Controller('auth')
export class AuthController {
	constructor(private authService: AuthService) {} //declares and assigns in one

	@Post('register') //adds register so url is now POST auth/register
	async register(@Body() dto: RegisterDto) {
		const user = await this.authService.register(
			dto.username,
			dto.email,
			dto.password);
		return user;
	}
}