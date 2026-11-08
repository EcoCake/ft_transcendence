import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Index,
} from 'typeorm';
import { User } from '../users/user.entity';
import { Conversation } from './conversation.entity';

export const MESSAGE_MAX_LENGTH = 500; //same cap as post bodies

@Entity()
@Index(['conversationId', 'createdAt']) //history is always "messages of one conversation by date"
export class Message {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  //not eager, we always know the conversation already. deleting it deletes its messages
  @ManyToOne(() => Conversation, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'conversationId' })
  conversation: Conversation;

  //the raw fk as a normal column too, so we can filter/return it without loading the conversation
  @Column()
  conversationId: string;

  @ManyToOne(() => User, { eager: true, onDelete: 'CASCADE' })
  sender: User;

  @Column({ type: 'varchar', length: MESSAGE_MAX_LENGTH })
  content: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  //set when the other person opens the conversation, null = unread
  @Column({ type: 'timestamptz', nullable: true })
  readAt: Date | null;
}
