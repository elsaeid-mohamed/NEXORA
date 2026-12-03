import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { Types } from 'mongoose';

@Injectable()
export class ParseObjectIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    const isValid =
      Types.ObjectId.isValid(value) && new Types.ObjectId(value).toString() === value;
    if (!isValid) {
      throw new BadRequestException('Invalid id');
    }
    return value;
  }
}
