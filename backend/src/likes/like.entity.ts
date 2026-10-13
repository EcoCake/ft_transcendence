import {
	Entity,
	PrimaryGeneratedColumn,
	CreateDateColumn,
	ManyToOne,
	Unique,
} from 'typeorm';
import { User } from '../users/user.entity';
import { Post } from '../posts/post.entity';

@Entity()
@Unique(['user', 'post'])
export class Like {
	@PrimaryGeneratedColumn('uuid')
	id: string;

	@ManyToOne(() => User, { eager: true, onDelete: 'CASCADE' })
	user: User;

	@ManyToOne(() => Post, { onDelete: 'CASCADE' })
	post: Post;

	@CreateDateColumn()
	createdAt: Date;
}