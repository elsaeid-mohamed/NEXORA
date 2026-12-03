import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ImageUploadModule } from '../../common/multer/image-upload.module';
import { AuthenticatorService } from './authenticator.service';
import { UserController } from './user.controller';
import { UserRepository } from './user.repository';
import { UserService } from './user.service';
import { userModelDefinition } from './user.schema';

@Module({
  imports: [MongooseModule.forFeatureAsync([userModelDefinition]), ImageUploadModule],
  controllers: [UserController],
  providers: [UserService, UserRepository, AuthenticatorService],
  exports: [UserService, UserRepository, AuthenticatorService],
})
export class UserModule {}
