import { Controller, Post, Get, Body, Res, Req, UseGuards, Patch } from '@nestjs/common'; //make class controller obv, marking method as handling post req, marking param as read from req body
import type { Response } from 'express'; //res to manip http response instead of letting nest do it, response to see methods/properties
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './jwt-auth.guard';
import type { RequestWithUser } from './jwt-auth.guard';
import { UpdateProfileDto } from '../users/dto/update-profile.dto';

//shared between login (sets it) and logout (clears it), same options both times so the
//browser actually recognizes its the same cookie and overwrites/expires it correctly
const ACCESS_TOKEN_COOKIE_OPTIONS = {
	httpOnly: true, //js cant read this cookie, secure from others js code
	secure: true, //https only
	sameSite: 'strict' as const, //against CSRF, so no hidden req thru other sites
};

@Controller('auth')
export class AuthController {
	constructor(
		private authService: AuthService,
		private usersService: UsersService,
	) {} //declares and assigns in one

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
			...ACCESS_TOKEN_COOKIE_OPTIONS,
			maxAge: 3600000, // 1 hour, matches JWT expiresIn in authmod
		});

		return { message: 'Login successful' };
	}

	@Post('logout')
	async logout(@Res({ passthrough: true }) res: Response) {
		res.clearCookie('access_token', ACCESS_TOKEN_COOKIE_OPTIONS);
		return { message: 'Logged out' };
	}

	@UseGuards(JwtAuthGuard) //cookie checked here, throws 401 if missing/invalid before this even runs
	@Get('me')
	async me(@Req() req: RequestWithUser) {
		return this.usersService.findById(req.user.sub); //fresh from db, not just whats in the token, so role/etc cant go stale
	}

	@UseGuards(JwtAuthGuard)
	@Patch('me') //patch = partial update
	async updateMe(@Body() dto: UpdateProfileDto, @Req() req: RequestWithUser) {
		return this.usersService.updateProf(req.user.sub, dto);
	}	

	@UseGuards(JwtAuthGuard)
	@Post('2fa/setup')
	async setupTwoFactor(@Req() req: RequestWithUser) {
		const { secret, qrCodeDataUrl } = await this.authService.generateTwoFactorSecret(req.user.email);
		await this.usersService.saveTwoFactorSecret(req.user.sub, secret);
		return { qrCodeDataUrl };
	}
}