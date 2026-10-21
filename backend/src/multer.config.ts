import { diskStorage } from 'multer';
import { extname } from 'path';
import { v4 as uuidv4 } from 'uuid';
import { BadRequestException } from '@nestjs/common';

export const multerConfig = {
	storage: diskStorage({
		destination: './uploads', //save all in folder called uploads
		filename: (req, file, cb) => { //renames file to create unique id and attaches og file extension (.jpg, .png)
			const uniqueName = `${uuidv4()}${extname(file.originalname)}`;
			cb(null, uniqueName);
		},
	}),
	fileFilter: (req, file, cb) => {
		const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']; //only allowing those types for now 
		if (!allowed.includes(file.mimetype)) {
			return cb(new BadRequestException('only image files allowed'), false);
		}
		cb(null, true);
	},
	limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
};