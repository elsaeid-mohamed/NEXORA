import { EmailField } from '../../../common/decorators/email-field.decorator';

export class EmailOnlyDto {
  @EmailField()
  email: string;
}
