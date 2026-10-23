import { diskStorage } from 'multer';
import { join } from 'path';
import { randomUUID } from 'crypto';
import { unlink } from 'fs/promises';
import { BadRequestException } from '@nestjs/common';

//one absolute path for saving, serving and deleting so they can never point at different folders
export const UPLOADS_DIR = join(process.cwd(), 'uploads');
//under /api so caddy forwards it to the backend (everything else goes to the frontend)
export const UPLOADS_URL_PREFIX = '/api/uploads/';

//extension comes from the allowed type, never from the users filename, else "bulls.html"
//sent as image/png would be saved as .html and served as a real page on our origin
const ALLOWED_TYPES: Record<string, string> = {
	'image/jpeg': '.jpg',
	'image/png': '.png',
	'image/webp': '.webp',
	'image/gif': '.gif',
};

export const multerConfig = {
	storage: diskStorage({
		destination: UPLOADS_DIR, //save all in folder called uploads
		filename: (req, file, cb) => { //unique id + extension matching the checked type
			cb(null, `${randomUUID()}${ALLOWED_TYPES[file.mimetype]}`);
		},
	}),
	fileFilter: (req, file, cb) => {
		if (!ALLOWED_TYPES[file.mimetype]) {
			return cb(new BadRequestException('only image files allowed'), false);
		}
		cb(null, true);
	},
	limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
};

//deletes a file we stored, ignores anything else (oauth avatars are external links, not ours to delete)
export async function deleteUpload(url: string | null | undefined): Promise<void> {
	if (!url || !url.startsWith(UPLOADS_URL_PREFIX))
		return;

	const fileName = url.slice(UPLOADS_URL_PREFIX.length);
	if (!fileName || fileName.includes('/') || fileName.includes('\\'))
		return;

	try {
		await unlink(join(UPLOADS_DIR, fileName)); // unlink deletes from disk
	} catch (error) {
		console.error('Failed to delete old upload:', error.message);
	}
}
