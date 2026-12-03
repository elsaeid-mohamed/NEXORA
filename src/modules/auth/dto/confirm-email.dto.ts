import { IsNumberString, Length } from 'class-validator';
import { EmailField } from '../../../common/decorators/email-field.decorator';

export class ConfirmEmailDto {
  @EmailField()
  email: string;

  @IsNumberString()
  @Length(6, 6)
  otp: string;
}
