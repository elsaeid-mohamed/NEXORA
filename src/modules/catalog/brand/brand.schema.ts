import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import { StoredImage, StoredImageSchema } from '../../../database/stored-image.schema';

@Schema({ timestamps: true })
export class Brand {
  @Prop({ required: true, unique: true, trim: true, minlength: 2, maxlength: 50 })
  name: string;

  @Prop({ required: true, unique: true })
  slug: string;

  @Prop({ type: StoredImageSchema })
  logo?: StoredImage;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  createdBy: Types.ObjectId;

  createdAt: Date;

  updatedAt: Date;
}

export type BrandDocument = HydratedDocument<Brand>;

export const BrandSchema = SchemaFactory.createForClass(Brand);
