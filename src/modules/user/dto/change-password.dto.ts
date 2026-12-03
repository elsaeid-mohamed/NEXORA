import { IsString } from 'class-validator';
import { PasswordField } from '../../../common/decorators/password-field.decorator';
import { Match } from '../../../common/validators/match.decorator';

export class ChangePasswordDto {
  @IsString()
  oldPassword: string;

  @PasswordField()
  newPassword: string;

  @Match('newPassword')
  confirmPassword: string;
}
