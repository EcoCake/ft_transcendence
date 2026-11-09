import { Injectable, UnauthorizedException, ConflictException, BadRequestException, OnModuleInit, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs'; //diff writing cuz we bcrypt doesnt export named things, import whole library
import { UsersService } from '../users/users.service';
import { User, UserRole } from '../users/user.entity';
import { authenticator } from 'otplib';
import * as QRCode from 'qrcode';
import { randomInt } from 'crypto';


//the only github data we keep
export interface GithubProfile {
  githubId: string;
  login: string;          //github username
  name: string | null;    //display name(can be empty)
  avatarUrl: string | null;
  email: string | null;   //primary + verified, null if github gives none
}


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

        if (!user || !user.password) //no password = github account, cant log in with email/password
      throw new UnauthorizedException('invalid email or password'); //not specifing for safety

    const passMatch = await bcrypt.compare(password, user.password); //bcrypt hashes given passw and comps, rets true or false. never unhash always rehash

    if (!passMatch){
      throw new UnauthorizedException('invalid email or password');
    }
    return user;
  }

  async login(email: string, password: string){
    const user = await this.validateUser(email, password);
    return this.loginResultFor(user);
  }

  //shared by email and gith: 2fa get 5min rest real token
  loginResultFor(user: User): { tempToken: string } | { access_token: string } {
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

  async fetchGithubProfile(code: string): Promise<GithubProfile> {
    //post to github so it gives whole reply as tokenRes then strip access token from it and store in tokendata
    const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, //sending and receiving json
      body: JSON.stringify({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: process.env.GITHUB_CALLBACK_URL,
      }),
      signal: AbortSignal.timeout(10000), //if github down give up after 10sec
    });
    const tokenData = (await tokenRes.json()) as { access_token?: string; error?: string };
    if (!tokenRes.ok || !tokenData.access_token) { //github answers 200 even on errors, so check the body too
      throw new UnauthorizedException('github code exchange failed');
    }

    //use the token to ask github who this is
    const headers = {
      Authorization: `Bearer ${tokenData.access_token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'ft_transcendence', //github api rejects requests without one
    };
    const [userRes, emailsRes] = await Promise.all([ //both at once possible
      fetch('https://api.github.com/user', { headers, signal: AbortSignal.timeout(10000) }),
      fetch('https://api.github.com/user/emails', { headers, signal: AbortSignal.timeout(10000) }),
    ]);
    if (!userRes.ok || !emailsRes.ok) {
      throw new UnauthorizedException('github profile fetch failed');
    }

    const user = (await userRes.json()) as { id: number; login: string; name: string | null; avatar_url: string | null };
    const emails = (await emailsRes.json()) as { email: string; primary: boolean; verified: boolean }[];
    const primary = emails.find((e) => e.primary && e.verified); //only trust an email github verified

    return {
      githubId: String(user.id),
      login: user.login,
      name: user.name,
      avatarUrl: user.avatar_url,
      email: primary?.email ?? null,
    };
  }

  async findOrCreateGithubUser(profile: GithubProfile): Promise<User> {
    //returning user: the github id never changes, so its always the same account here
    const existing = await this.usersService.findByGithubId(profile.githubId);
    if (existing) return existing;

    //new user: needs an email that isnt already someone elses
    if (!profile.email) {
      throw new BadRequestException('github_no_email');
    }
    if (await this.usersService.findByEmail(profile.email)) {
      throw new ConflictException('github_email_taken');
    }

    const username = await this.pickFreeUsername(profile.login);
    try {
      return await this.usersService.create({
        username,
        email: profile.email,
        password: null, //github account, logs in through github only
        githubId: profile.githubId,
        displayName: (profile.name ?? profile.login).slice(0, 20), //same 20 max as UpdateProfileDto
        avatarUrl: profile.avatarUrl ?? undefined,
      });
    } catch (error) {
      //double click: the other callback created this github user a moment before us, use that one
      if (error.code === '23505') {
        const created = await this.usersService.findByGithubId(profile.githubId);
        if (created) return created;
      }
      throw error;
    }
  }

  //github logins are 1-39 chars, ours 3-20 and unique -> try as is, else add random digits
  private async pickFreeUsername(login: string): Promise<string> {
    const base = login.slice(0, 20);
    if (base.length >= 3 && !(await this.usersService.findByUser(base))) return base;

    for (let i = 0; i < 5; i++) {
      const candidate = `${login.slice(0, 15)}_${randomInt(1000, 10000)}`; //max 15 + 5 from for = 20
      if (!(await this.usersService.findByUser(candidate))) return candidate;
    }
    throw new ConflictException('github_username'); //5 unlucky tries in a row, practically never
  }
}
