import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import { unlink } from 'fs/promises';

export interface UploadedImage {
  url: string;
  publicId: string;
}

@Injectable()
export class CloudService {
  private readonly logger = new Logger(CloudService.name);

  constructor(config: ConfigService) {
    cloudinary.config({
      cloud_name: config.getOrThrow<string>('CLOUD_NAME'),
      api_key: config.getOrThrow<string>('API_KEY'),
      api_secret: config.getOrThrow<string>('API_SECRET'),
      secure: true,
    });
  }

  async uploadImage(filePath: string, folder: string): Promise<UploadedImage> {
    try {
      const result = await cloudinary.uploader.upload(filePath, {
        folder,
        resource_type: 'image',
      });
      return { url: result.secure_url, publicId: result.public_id };
    } catch (error) {
      this.logger.error(error instanceof Error ? error.message : String(error));
      throw new InternalServerErrorException('Image upload failed');
    } finally {
      await unlink(filePath).catch(() => undefined);
    }
  }

  async deleteImage(publicId: string): Promise<void> {
    try {
      await cloudinary.uploader.destroy(publicId);
    } catch (error) {
      this.logger.warn(error instanceof Error ? error.message : String(error));
    }
  }
}
