import { IsIn, IsOptional, IsString, Length, Matches } from 'class-validator';
import { EmailField } from '../../../common/decorators/email-field.decorator';
import { PasswordField } from '../../../common/decorators/password-field.decorator';
import { Role } from '../../../common/enums/role.enum';
import { Match } from '../../../common/validators/match.decorator';

export class SignupDto {
  @IsString()
  @Length(2, 30)
  firstName: string;

  @IsString()
  @Length(2, 30)
  lastName: string;

  @EmailField()
  email: string;

  @PasswordField()
  password: string;

  @Match('password')
  confirmPassword: string;

  @Matches(/^\+?[0-9]{10,15}$/, { message: 'phone must be a valid phone number' })
  phone: string;

  @IsOptional()
  @IsIn([Role.Customer, Role.Seller])
  role?: Role;
}
