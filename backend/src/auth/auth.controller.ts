import { Controller, Post, Body, Res } from '@nestjs/common'; //make class controller obv, marking method as handling post req, marking param as read from req body
import type { Response } from 'express'; //res to manip http response instead of letting nest do it, response to see methods/properties
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';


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

	@Post('login')
	async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) { //PASSTHRU important, w/o nest expects me to handle ret fully, w it i can do extra things (like cookie) but it handles gettin ret and turning that into json
		const { access_token } = await this.authService.login(dto.email, dto.password);

		res.cookie('access_token', access_token, {
			httpOnly: true, //js cant read this cookie, secure from others js code
			secure: true, //https only
			sameSite: 'strict', //against CSRF, so no hidden req thru other sites
			maxAge: 3600000, // 1 hour, matches JWT expiresIn in authmod
		});

		return { message: 'Login successful' };
	}
}