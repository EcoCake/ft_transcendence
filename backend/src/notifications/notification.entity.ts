import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  Index,
} from 'typeorm';
import { User } from '../users/user.entity';
import { Post } from '../posts/post.entity';

export enum NotificationType {
  LIKE = 'like',
  REBLOG = 'reblog',
  FOLLOW = 'follow',
  COMMENT = 'comment',
  //admin part
  POST_REMOVED = 'post_removed',
  COMMENT_REMOVED = 'comment_removed',
  PROFILE_EDITED = 'profile_edited',
  ROLE_CHANGED = 'role_changed',
}

@Entity()
@Index(['recipient', 'createdAt']) //the bell always asks "newest notifications of user X"
export class Notification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  //who gets it. not eager, we always filter by it but never read it back
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  recipient: User;

  //who did it. eager because every notification shows their name + avatar
  @ManyToOne(() => User, { eager: true, onDelete: 'CASCADE' })
  actor: User;

  @Column({ type: 'enum', enum: NotificationType })
  type: NotificationType;

  //the liked/reblogged/commented post, null for follows. post deleted -> its notifications go too
  @ManyToOne(() => Post, { nullable: true, onDelete: 'CASCADE' })
  post: Post | null;

  @Column({ default: false })
  isRead: boolean;

  @CreateDateColumn()
  createdAt: Date;
}
