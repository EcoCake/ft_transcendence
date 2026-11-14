import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Block } from './block.entity';
import { UsersService } from '../users/users.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';

export type BlockState = { blockedByMe: boolean; blockedMe: boolean };

@Injectable()
export class BlocksService {
  constructor(
    @InjectRepository(Block)
    private blocksRepository: Repository<Block>,
    private usersService: UsersService,
    private realtime: RealtimeGateway,
  ) {}

  //ids of everyone I blocked, for the frontend to know which menus say "Unblock"
  async blockedByMe(meId: string): Promise<string[]> {
    const rows = await this.blocksRepository.find({
      where: { blockerId: meId },
      select: { blockedId: true },
    });
    return rows.map((r) => r.blockedId);
  }

  async block(meId: string, otherId: string): Promise<void> {
    if (meId === otherId) {
      throw new BadRequestException('you cant block yourself');
    }
    if (!(await this.usersService.findById(otherId))) {
      throw new NotFoundException('user not found');
    }
    //orIgnore: blocking twice (double click, two tabs) is not an error
    await this.blocksRepository
      .createQueryBuilder()
      .insert()
      .values({ blockerId: meId, blockedId: otherId })
      .orIgnore()
      .execute();
    this.announce(meId, otherId, true);
  }

  async unblock(meId: string, otherId: string): Promise<void> {
    await this.blocksRepository.delete({ blockerId: meId, blockedId: otherId });
    this.announce(meId, otherId, false);
  }

  //either direction, the chat refuses messages both ways while one exists
  async isBlockedEitherWay(a: string, b: string): Promise<boolean> {
    return this.blocksRepository.exists({
      where: [
        { blockerId: a, blockedId: b },
        { blockerId: b, blockedId: a },
      ],
    });
  }

  //for the chat list: block state between me and each of these people, one query
  async statesAmong(
    meId: string,
    otherIds: string[],
  ): Promise<Map<string, BlockState>> {
    const states = new Map<string, BlockState>();
    if (otherIds.length === 0) return states;
    const rows = await this.blocksRepository.find({
      where: [
        { blockerId: meId, blockedId: In(otherIds) },
        { blockerId: In(otherIds), blockedId: meId },
      ],
    });
    for (const row of rows) {
      const otherId = row.blockerId === meId ? row.blockedId : row.blockerId;
      const state = states.get(otherId) ?? {
        blockedByMe: false,
        blockedMe: false,
      };
      if (row.blockerId === meId) state.blockedByMe = true;
      else state.blockedMe = true;
      states.set(otherId, state);
    }
    return states;
  }

  //both peoples tabs: open chat windows lock/unlock their input without a reload
  private announce(blockerId: string, blockedId: string, isBlocked: boolean) {
    const event = { blockerId, blockedId, isBlocked };
    this.realtime.emitToUser(blockerId, 'block:changed', event);
    this.realtime.emitToUser(blockedId, 'block:changed', event);
  }
}
