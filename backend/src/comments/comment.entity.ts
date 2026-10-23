import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../users/user.entity';
import { Post } from '../posts/post.entity';

@Entity()
export class Comment {
	@PrimaryGeneratedColumn('uuid')
	id: string;

	@ManyToOne(() => User, { eager:true, onDelete: 'CASCADE'})
	author: User;

	@ManyToOne(() => Post, { onDelete: 'CASCADE' })
	post: Post;

	@Column({ type: 'varchar', length: 200 }) //so db wont accept over 200, safety net and matching frontend CommentSection.tsx
	content: string;

	@CreateDateColumn()
	createdAt: Date;

	@UpdateDateColumn()
	updatedAt: Date;
}