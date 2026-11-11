import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Request } from 'express';
import { from, Observable, throwError } from 'rxjs';
import { catchError, mergeMap } from 'rxjs/operators';
import { deleteUpload, UPLOADS_URL_PREFIX } from './multer.config';

//multer saves the file BEFORE the ValidationPipe and the controller run, so if anything after it
//fails (bad dto, refused post, db error) the file would stay on disk belonging to nothing.
//put this AFTER FileInterceptor in @UseInterceptors: any error on the way out deletes that file
@Injectable()
export class UploadCleanupInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>();

    return next.handle().pipe(
      catchError((error: unknown) => {
        const file = req.file;
        if (!file) return throwError(() => error);
        return from(deleteUpload(`${UPLOADS_URL_PREFIX}${file.filename}`)).pipe(
          mergeMap(() => throwError(() => error)),
        );
      }),
    );
  }
}
