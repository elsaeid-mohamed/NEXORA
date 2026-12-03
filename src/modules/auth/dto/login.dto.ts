import { IsString } from 'class-validator';
import { EmailField } from '../../../common/decorators/email-field.decorator';

export class LoginDto {
  @EmailField()
  email: string;

  @IsString()
  password: string;
}
