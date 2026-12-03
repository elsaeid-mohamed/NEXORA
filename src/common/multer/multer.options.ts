import { BadRequestException } from '@nestjs/common';
import { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';
import { randomUUID } from 'crypto';
import { mkdirSync } from 'fs';
import { diskStorage } from 'multer';
import { tmpdir } from 'os';
import { extname, join } from 'path';

export const uploadDirectory = join(tmpdir(), 'ecommerce-uploads');

interface LocalUploadConfig {
  allowedMimeTypes: string[];
  maxFileSizeInMb: number;
}

export function createLocalUploadOptions(config: LocalUploadConfig): MulterOptions {
  mkdirSync(uploadDirectory, { recursive: true });

  return {
    storage: diskStorage({
      destination: (_request, _file, callback) => callback(null, uploadDirectory),
      filename: (_request, file, callback) =>
        callback(null, `${randomUUID()}${extname(file.originalname).toLowerCase()}`),
    }),
    fileFilter: (_request, file, callback) => {
      if (config.allowedMimeTypes.includes(file.mimetype)) {
        return callback(null, true);
      }
      callback(
        new BadRequestException(
          `Unsupported file type, allowed types: ${config.allowedMimeTypes.join(', ')}`,
        ),
        false,
      );
    },
    limits: { fileSize: config.maxFileSizeInMb * 1024 * 1024 },
  };
}
