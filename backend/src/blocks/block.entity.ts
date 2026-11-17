import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  Unique,
  Column,
} from 'typeorm';
import { User } from '../users/user.entity';

//blocker blocked blocked. one row per direction, so two people can block each other
@Entity()
@Unique(['blockerId', 'blockedId'])
export class Block {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  //not eager: we only ever need the ids, never the whole users
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  blocker: User;

  @Column()
  blockerId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  blocked: User;

  @Column()
  blockedId: string;

  @CreateDateColumn()
  createdAt: Date;
}
