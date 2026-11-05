import { Injectable, UnauthorizedException, ConflictException, BadRequestException, OnModuleInit, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs'; //diff writing cuz we bcrypt doesnt export named things, import whole library
import { UsersService } from '../users/users.service';
import { UserRole } from '../users/user.entity';
import { authenticator } from 'otplib';
import * as QRCode from 'qrcode';

@Injectable()
export class AuthService implements OnModuleInit{
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}


  //creates admin if none exists
  private readonly logger = new Logger(AuthService.name);

  async onModuleInit() {
    await this.seedAdmin();
  }

  private async seedAdmin() {
    const username = process.env.ADMIN_USERNAME;
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;

    if (!username || !email || !password) {
      this.logger.warn('ADMIN_* env vars missing, skipping admin seed');
      return;
    }

    const emailTaken = await this.usersService.findByEmail(email);
    const usernameTaken = await this.usersService.findByUser(username);

    if (emailTaken || usernameTaken) {
      this.logger.log('admin seed skipped: username or email already exists');
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await this.usersService.create({
      username,
      email,
      password: hashedPassword,
      role: UserRole.ADMIN,
    });
    this.logger.log(`admin account created: ${username}`);
  }
  //end of admin part

  async register(username: string, email: string, password: string) {
    const hashedPassword = await bcrypt.hash(password, 10); //makes hash, promise built into bcrypt func

    try
    {
      const user = await this.usersService.create({
        username,
        email,
        password: hashedPassword,
    });
    return user;
    }
    catch (error) 
    {
      if (error.code === '23505') { //23505 postgres spec code for constraint violation (unique in user.entity in this case) //=== strict quality no conversion while == tries to conv to same type first (ts thing)
        throw new ConflictException('Username or email already in use');
      }
      throw error;
    }
  }

  async validateUser(email: string, password: string){
    const user = await this.usersService.findByEmail(email); //returns null if cant find

    if (!user)
      throw new UnauthorizedException('invalid email or password'); //not specifing for safety

    const passMatch = await bcrypt.compare(password, user.password); //bcrypt hashes given passw and comps, rets true or false. never unhash always rehash

    if (!passMatch){
      throw new UnauthorizedException('invalid email or password');
    }
    return user;
  }

  async login(email: string, password: string){
    const user = await this.validateUser(email, password);

    if (user.twoFactorEnabled) {
      const tempToken = this.jwtService.sign(
        { sub: user.id },
        { secret: `${process.env.JWT_SECRET}-2fa`, expiresIn: '5m' }, //new secret for temptoken, if same jwtsecret someone can put it into cookie with browser dev tools and bypass 2fa
      );
      return { tempToken };
    }

    const payload = { sub: user.id, email: user.email, role: user.role }; //sub = subject
    const token = this.jwtService.sign(payload);

    return { access_token: token };
  }

  async loginWithTwoFactor(tempToken: string, code: string) 
  {
    let payload: { sub: string };
    try {
      payload = await this.jwtService.verifyAsync(tempToken, { //this payload only to know who logs in
        secret: `${process.env.JWT_SECRET}-2fa`,
      });
    } catch {
      throw new UnauthorizedException('invalid or expired 2FA session');
    }

    const user = await this.usersService.findById(payload.sub);

    if (!user || !user.twoFactorEnabled || !user.twoFactorSecret) {
      throw new UnauthorizedException('invalid 2FA session');
    }

    if (code == user.lastUsed2FACode) {
      throw new UnauthorizedException('code already used');
    }

    const isValid = authenticator.check(code, user.twoFactorSecret); //recomputes and checks db vs code like in verify

    if (!isValid) {
      throw new UnauthorizedException('invalid 2FA code');
    }

    await this.usersService.setLastUsed2FACode(user.id, code);
    const jwtPayload = { sub: user.id, email: user.email, role: user.role };
    return { access_token: this.jwtService.sign(jwtPayload) };
  }

  async generateTwoFactorSecret(email: string) {
    const secret = authenticator.generateSecret();
    const otpauthUrl = authenticator.keyuri(email, 'Transendence', secret); //keyuri creates the actual link that u find via qrcode & set name to transendence for now
    const qrCodeDataUrl = await QRCode.toDataURL(otpauthUrl); //makes qrcode w the link
    return { secret, qrCodeDataUrl };
  }

  async verifyAndEnableTwoFactor(userId: string, code: string) {
    const user = await this.usersService.findById(userId);

    if (!user || !user.twoFactorSecret) {
      throw new BadRequestException('2FA setup not started');
    }

    if (code == user.lastUsed2FACode) {
      throw new UnauthorizedException('code already used');
    }

    const isValid = authenticator.check(code, user.twoFactorSecret); //true or false, checks db vs code from phone

    if (!isValid) {
      throw new UnauthorizedException('invalid 2FA code');
    }

    await this.usersService.setLastUsed2FACode(userId, code);
    await this.usersService.enableTwoFactor(userId);
    return { message: '2FA enabled' };
  }

  async disableTwoFactor(userId: string, code: string) {
    const user = await this.usersService.findById(userId);

    if (!user || !user.twoFactorEnabled || !user.twoFactorSecret) {
      throw new BadRequestException('2FA is not enabled');
    }

    if (code == user.lastUsed2FACode) {
      throw new UnauthorizedException('code already used');
    }

    const isValid = authenticator.check(code, user.twoFactorSecret); //need a valid code so a stolen session cant just turn 2fa off

    if (!isValid) {
      throw new UnauthorizedException('invalid 2FA code');
    }

    await this.usersService.disableTwoFactor(userId);
    return { message: '2FA disabled' };
  }
}
