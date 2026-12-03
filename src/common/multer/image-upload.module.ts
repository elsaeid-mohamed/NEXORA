import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { createLocalUploadOptions } from './multer.options';

@Module({
  imports: [
    MulterModule.register(
      createLocalUploadOptions({
        allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
        maxFileSizeInMb: 5,
      }),
    ),
  ],
  exports: [MulterModule],
})
export class ImageUploadModule {}
