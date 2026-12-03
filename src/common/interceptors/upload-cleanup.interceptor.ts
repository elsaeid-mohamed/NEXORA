import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Request } from 'express';
import { unlink } from 'fs/promises';
import { Observable, from, throwError } from 'rxjs';
import { catchError, mergeMap } from 'rxjs/operators';

@Injectable()
export class UploadCleanupInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();

    return next.handle().pipe(
      catchError((error: unknown) => {
        const uploadedFiles = [
          request.file,
          ...(Array.isArray(request.files) ? request.files : []),
        ].filter((file): file is Express.Multer.File => file !== undefined);

        return from(
          Promise.all(uploadedFiles.map((file) => unlink(file.path).catch(() => undefined))),
        ).pipe(mergeMap(() => throwError(() => error)));
      }),
    );
  }
}
