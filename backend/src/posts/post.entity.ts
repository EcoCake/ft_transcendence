import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../users/user.entity';

export enum PostType {
  TEXT = 'text',
  PHOTO = 'photo',
  LINK = 'link',
  QUOTE = 'quote',
}

@Entity()
export class Post {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  //eager:true so a plain findAll returns author info too no extra relations option needed at every call site
  @ManyToOne(() => User, { eager: true, onDelete: 'CASCADE' })
  author: User;

  @Column({ type: 'varchar', length: 500 }) //matches the 500 char hard stop from the frontend composer
  content: string;

  @Column({ type: 'simple-array', default: '' }) //typeorm stores this as one comma separated text column fine for max 5 short tags
  tags: string[];

  @Column({ type: 'enum', enum: PostType, default: PostType.TEXT })
  type: PostType;

  @Column({ nullable: true })
  imageUrl: string;

  @Column({ nullable: true })
  linkUrl: string;

  @Column({ nullable: true })
  quoteAttribution: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
