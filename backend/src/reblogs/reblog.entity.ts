import {
	Entity,
	PrimaryGeneratedColumn,
	Column,
	CreateDateColumn,
	ManyToOne,
	Unique,
} from 'typeorm';
import { User } from '../users/user.entity';
import { Post } from '../posts/post.entity';

@Entity()
@Unique(['user', 'post']) //one reblog per user per post
export class Reblog {
 @PrimaryGeneratedColumn('uuid')
 id: string;

 @ManyToOne(() => User, {eager: true, onDelete: 'CASCADE'})
 user: User;

 @ManyToOne(() => Post, {eager: true, onDelete: 'CASCADE'})
 post: Post;

 @CreateDateColumn()
 createdAt: Date;
}