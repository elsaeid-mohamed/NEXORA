import { IsNumberString, Length } from 'class-validator';
import { EmailField } from '../../../common/decorators/email-field.decorator';
import { PasswordField } from '../../../common/decorators/password-field.decorator';
import { Match } from '../../../common/validators/match.decorator';

export class ResetPasswordDto {
  @EmailField()
  email: string;

  @IsNumberString()
  @Length(6, 6)
  otp: string;

  @PasswordField()
  newPassword: string;

  @Match('newPassword')
  confirmPassword: string;
}
