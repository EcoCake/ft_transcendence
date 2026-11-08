import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
} from 'typeorm';
import { User } from '../users/user.entity';

export enum ConversationStatus {
  REQUEST = 'request', //recipient hasnt accepted yet, shows in their requests box
  ACCEPTED = 'accepted', //normal dm for both
  //recipient declined: gone from their lists for good, but the sender is never told and keeps seeing
  //"pending". their messages still save but reach nobody. reopens only if the recipient writes themselves
  DECLINED = 'declined',
}

//one row per pair of users, no group chats
@Entity()
export class Conversation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  //both ids sorted and joined ("a:b") so A->B and B->A are the same row, unique stops a double click
  //from creating two conversations for the same pair
  @Column({ unique: true })
  pairKey: string;

  @ManyToOne(() => User, { eager: true, onDelete: 'CASCADE' })
  initiator: User; //who started it

  @ManyToOne(() => User, { eager: true, onDelete: 'CASCADE' })
  recipient: User; //the one who has to accept if its a request

  @Column({
    type: 'enum',
    enum: ConversationStatus,
    default: ConversationStatus.REQUEST,
  })
  status: ConversationStatus;

  //null until the first message, empty conversations stay out of the inbox lists
  //also what we sort the inbox by
  @Column({ type: 'timestamptz', nullable: true })
  lastMessageAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;
}
