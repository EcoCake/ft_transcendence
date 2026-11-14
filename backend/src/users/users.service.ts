import { Injectable, NotFoundException } from '@nestjs/common'; //makes injectable decorator available
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserRole } from './user.entity';

@Injectable() //injectable means class can be injected into other classes (for controller and authsrvice)
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,//nest supplies args to contructor by itself. (creates user repo by itself as well)
  ) {}

  async findByEmail(email: string): Promise<User | null> { //promise returns either user or null
    return this.usersRepository.findOne({ where: { email: email.toLowerCase().trim() } });
  }

  async findById(id: string): Promise<User | null> { //used by posts.service to check authorId is real see explain.txt
    return this.usersRepository.findOne({ where: { id } });
  }

  //cheap check for JwtAuthGuard on every request, no need to load the whole row
  async exists(id: string): Promise<boolean> {
    return this.usersRepository.exists({ where: { id } });
  }

  async findByUser(username: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { username } });
  }

  async findByGithubId(githubId: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { githubId } });
  }

  async create(userData: Partial<User>): Promise<User> { //accepts obj with some of users fields since id not set by us
    if (userData.email) {
      userData.email = userData.email.toLowerCase().trim();
    }
    const user = this.usersRepository.create(userData); //creates user, next line saves in db and returns saved row with autogenereated fields filled
    return this.usersRepository.save(user);
  }
  
  //makes profile update parts without wiping other parts (pfp,banner,bio,dplay name)
  async updateProf(userId: string, updateData: Partial<User>): Promise<User> 
  {
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('user not found');
    }

    const cleanedData: Partial<User> = {};

    for (const key in updateData) 
    {
      if (updateData[key] !== undefined) {
        cleanedData[key] = updateData[key];
      }
    }

    Object.assign(user, cleanedData); //copies every field from cleanData onto user (overwrites)
    return this.usersRepository.save(user);
  }

  async saveTwoFactorSecret(userId: string, secret: string): Promise<void> {
    await this.usersRepository.update(userId, { twoFactorSecret: secret });
  }

  async enableTwoFactor(userId: string): Promise<void> {
    await this.usersRepository.update(userId, { twoFactorEnabled:true });
  }

  async disableTwoFactor(userId: string): Promise<void> {
    await this.usersRepository.update(userId, { twoFactorEnabled: false, twoFactorSecret: null, lastUsed2FACode: null }); //wipe secret so a fresh setup is needed
  }

  async setLastUsed2FACode(userId: string, code: string): Promise<void> {
    await this.usersRepository.update(userId, { lastUsed2FACode: code });
  }

  //called by the realtime gateway when a users first socket connects / last socket disconnects
  async setOnline(userId: string, isOnline: boolean): Promise<void> {
    await this.usersRepository.update(userId, { isOnline });
  }

  //on backend boot nobody has a socket yet, but the db might still say true from before a crash/restart
  async resetAllOnline(): Promise<void> {
    await this.usersRepository.update({ isOnline: true }, { isOnline: false });
  }

  //admin
  async findAll(): Promise<User[]> {
    return this.usersRepository.find({ order: { createdAt: 'ASC' } }); //oldest first/ascending
  }

  async setRole(userId: string, role: UserRole): Promise<User> {
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('user not found');
    }
    user.role = role;
    return this.usersRepository.save(user);
  }

  async remove(userId: string): Promise<void> {
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('user not found');
    }
    await this.usersRepository.remove(user); //onDelete CASCADE used everywhere w user(check entities),clears everthing (posts,comments,likes, reblogs etc)
  }

  async isStaff(userId: string): Promise<boolean> {
    const user = await this.findById(userId);
    return user?.role === UserRole.MOD || user?.role === UserRole.ADMIN; //user?.roleif null give undef instead of crash
  }

  //navbar @users search: matches username or display name anywhere, people whose username STARTS with
  //the query come first. finds everyone, not just people who already posted (the feed only knows those)
  async search(query: string, limit = 20): Promise<User[]> {
    //% and _ are wildcards in LIKE, escape them so searching "a_b" means a literal a_b
    const escaped = query.replace(/[\\%_]/g, (c) => `\\${c}`);
    return this.usersRepository
      .createQueryBuilder('u')
      .where('(u.username ILIKE :contains OR u.displayName ILIKE :contains)', {
        contains: `%${escaped}%`,
      })
      .orderBy('CASE WHEN u.username ILIKE :prefix THEN 0 ELSE 1 END', 'ASC')
      .addOrderBy('u.username', 'ASC')
      .setParameter('prefix', `${escaped}%`)
      .limit(limit)
      .getMany();
  }
}