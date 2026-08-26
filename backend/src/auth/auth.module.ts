import { Module } from '@nestjs/common';
import { JwtModule} from '@nestjs/jwt';
import { UsersModule } from '../users/users.module';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';

@Module({
	imports: 
	[ 
		UsersModule,
		JwtModule.register({
			secret: process.env.JWT_SECRET,
			signOptions: { expiresIn: '1h' },
		}),
	],
	controllers: [AuthController],
	providers: [AuthService], //makes dependency injection aka nestjs will construct and hand it to whatever asks for it
	exports: [AuthService, JwtModule], //JwtModule exported so JwtAuthGuard (used outside this module, eg in posts) can get a JwtService
})
export class AuthModule {}