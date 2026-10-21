import { Controller, Post, Get, Body, Res, Req, UseGuards, Patch, BadRequestException, NotFoundException } from '@nestjs/common'; //make class controller obv, marking method as handling post req, marking param as read from req body
import type { Response } from 'express'; //res to manip http response instead of letting nest do it, response to see methods/properties
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { Login2faDto } from './dto/login2fa.dto';
import { Verify2faDto } from './dto/verify2fa.dto';
import { JwtAuthGuard } from './jwt-auth.guard';
import type { RequestWithUser } from './jwt-auth.guard';
import { UpdateProfileDto } from '../users/dto/update-profile.dto';
import { Throttle } from '@nestjs/throttler';
import { SESSION_TTL_SECONDS } from './session.config';
import { UseInterceptors, UploadedFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Express } from 'express';
import { multerConfig } from '../multer.config';
import { unlink } from 'fs/promises';
import { join } from 'path';

//shared between login (sets it) and logout (clears it), same options both times so the
//browser actually recognizes its the same cookie and overwrites/expires it correctly
const ACCESS_TOKEN_COOKIE_OPTIONS = {
	httpOnly: true, //js cant read this cookie, secure from others js code
	secure: true, //https only
	sameSite: 'strict' as const, //against CSRF, so no hidden req thru other sites
};

const SESSION_COOKIE_MAX_AGE = SESSION_TTL_SECONDS * 1000; //cookie maxAge is in ms, jwt expiresIn in seconds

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

	@Throttle({ default: { limit: 5, ttl: 60000 } }) //against password bruteforce
	@Post('login')//either accesstoken if login succeeded else if 2fa code not entered yet temptoken
	async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) { //PASSTHRU important, w/o nest expects me to handle ret fully, w it i can do extra things (like cookie) but it handles gettin ret and turning that into json
		const result = await this.authService.login(dto.email, dto.password);

		if ('tempToken' in result) {
			return { twoFactorRequired: true, tempToken: result.tempToken };
		}

		res.cookie('access_token', result.access_token, {
			...ACCESS_TOKEN_COOKIE_OPTIONS,
			maxAge: SESSION_COOKIE_MAX_AGE, //same length as the jwt inside it, see session.config.ts
		});

		return { message: 'Login successful' };
	}

	@Throttle({ default: { limit: 5, ttl: 60000 } })
	@Post('2fa/login')
	async loginWithTwoFactor(@Body() dto: Login2faDto, @Res({ passthrough: true }) res: Response) {
		const { access_token } = await this.authService.loginWithTwoFactor(dto.tempToken, dto.code); //jwt payload

		res.cookie('access_token', access_token, {
			...ACCESS_TOKEN_COOKIE_OPTIONS,
			maxAge: SESSION_COOKIE_MAX_AGE,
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
		const user = await this.usersService.findById(req.user.sub);
		if (user?.twoFactorEnabled) { //new secret would overwrite the one in their auth app and lock them out, disable first
			throw new BadRequestException('2FA already enabled');
		}
		const { secret, qrCodeDataUrl } = await this.authService.generateTwoFactorSecret(req.user.email);
		await this.usersService.saveTwoFactorSecret(req.user.sub, secret);
		return { qrCodeDataUrl };
	}

	@UseGuards(JwtAuthGuard)
	@Throttle({ default: { limit: 5, ttl: 60000 } })
	@Post('2fa/verify')
	async verifyTwoFactor(@Body() dto: Verify2faDto, @Req() req: RequestWithUser) {
		return this.authService.verifyAndEnableTwoFactor(req.user.sub, dto.code);
	}

	@UseGuards(JwtAuthGuard)
	@Throttle({ default: { limit: 5, ttl: 60000 } })
	@Post('2fa/disable')
	async disableTwoFactor(@Body() dto: Verify2faDto, @Req() req: RequestWithUser) {
		return this.authService.disableTwoFactor(req.user.sub, dto.code);
	}

	@UseGuards(JwtAuthGuard)
	@Post('me/avatar')
	@UseInterceptors(FileInterceptor('file', multerConfig))
	async uploadAvatar(@UploadedFile() file: Express.Multer.File, @Req() req: RequestWithUser) {
		if (!file) 
			throw new BadRequestException('no file uploaded');

		const user = await this.usersService.findById(req.user.sub);
		if (!user)
			throw new NotFoundException('user not found');

		if (user.avatarUrl) { //if they swap pfps we need to delete old image
			const oldFileName = user.avatarUrl.split('/').pop() || '';  // extract just filename (e.g. "12345.jpg" from "/uploads/12345.jpg")
			const oldFilePath = join(process.cwd(), 'uploads', oldFileName); //cant give url else will search wrong place (absolute path)
			
			try {
				await unlink(oldFilePath); // unlink deletes from disk
			} catch (error) {
				console.error('Failed to delete old avatar:', error.message);
			}
		}

		//Save the new URL to the database
		const avatarUrl = `/uploads/${file.filename}`;
		await this.usersService.updateProf(req.user.sub, { avatarUrl });
		
		return { avatarUrl };
	}

	//banner got exact same system as avatar
	@UseGuards(JwtAuthGuard)
	@Post('me/banner')
	@UseInterceptors(FileInterceptor('file', multerConfig))
	async uploadBanner(@UploadedFile() file: Express.Multer.File, @Req() req: RequestWithUser) {
		if (!file) throw new BadRequestException('no file uploaded');

		const user = await this.usersService.findById(req.user.sub);
		if (!user)
			throw new NotFoundException('user not found');
		if (user.bannerUrl) {
			const oldFileName = user.bannerUrl.split('/').pop() || ''; 
			const oldFilePath = join(process.cwd(), 'uploads', oldFileName);
			
			try {
				await unlink(oldFilePath);
			} catch (error) {
				console.error('Failed to delete old banner:', error.message);
			}
		}

		const bannerUrl = `/uploads/${file.filename}`;
		await this.usersService.updateProf(req.user.sub, { bannerUrl });
		
		return { bannerUrl };
	}
}
