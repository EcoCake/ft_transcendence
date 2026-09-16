import {
	Entity,
	PrimaryGeneratedColumn,
	Column,
	CreateDateColumn,
	ManyToOne,
	Unique,
} from 'typeorm';
import { User } from '../users/user.entity';

@Entity()
@Unique(['follower', 'followed']) //class lvl decorator
export class Follow {
 @PrimaryGeneratedColumn('uuid')
 id: string;
//=> takes no arg, ret user
 @ManyToOne(() => User, {eager: true, onDelete: 'CASCADE'}) //eager ret user obj not just uuid, cascade remove all rows containing user once user del
 follower: User;

 @ManyToOne(() => User, {eager: true, onDelete: 'CASCADE'}) 
 followed: User;

 @CreateDateColumn()
 createdAt: Date;
}