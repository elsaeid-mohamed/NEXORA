import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { AsyncModelFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { Role } from '../../common/enums/role.enum';
import { StoredImage, StoredImageSchema } from '../../database/stored-image.schema';
import { SecurityService } from '../../shared/security.service';

@Schema({ _id: true })
export class SavedAddress {
  _id: Types.ObjectId;

  @Prop({ required: true, trim: true })
  label: string;

  @Prop({ required: true, trim: true })
  fullName: string;

  @Prop({ required: true, trim: true })
  phone: string;

  @Prop({ required: true, trim: true })
  addressLine: string;

  @Prop({ required: true, trim: true })
  city: string;

  @Prop({ required: true, trim: true })
  country: string;

  @Prop({ type: String, trim: true })
  postalCode?: string;

  @Prop({ default: false })
  isDefault?: boolean;
}

const SavedAddressSchema = SchemaFactory.createForClass(SavedAddress);

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true, trim: true, minlength: 2, maxlength: 30 })
  firstName: string;

  @Prop({ required: true, trim: true, minlength: 2, maxlength: 30 })
  lastName: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  @Prop({ required: true, select: false })
  password: string;

  @Prop({ required: true })
  phone: string;

  @Prop({ type: String, enum: Object.values(Role), default: Role.Customer })
  role: Role;

  @Prop({ default: false })
  isEmailConfirmed: boolean;

  @Prop({ type: StoredImageSchema })
  profileImage?: StoredImage;

  @Prop({ type: [SavedAddressSchema], default: [] })
  savedAddresses: SavedAddress[];

  @Prop({ type: Date })
  changeCredentialsTime?: Date;

  createdAt: Date;

  updatedAt: Date;
}

export type UserDocument = HydratedDocument<User>;

export const UserSchema = SchemaFactory.createForClass(User);

export const userModelDefinition: AsyncModelFactory = {
  name: User.name,
  inject: [SecurityService],
  useFactory: (securityService: SecurityService) => {
    UserSchema.pre('save', async function () {
      if (this.isModified('password')) {
        this.password = await securityService.hash(this.password);
      }
      if (this.isModified('phone')) {
        this.phone = securityService.encrypt(this.phone);
      }
    });
    return UserSchema;
  },
};
