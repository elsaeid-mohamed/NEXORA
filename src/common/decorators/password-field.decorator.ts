import { applyDecorators } from '@nestjs/common';
import { IsString, Matches } from 'class-validator';

export const PasswordField = () =>
  applyDecorators(
    IsString(),
    Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,64}$/, {
      message:
        'password must be 8 to 64 characters and include uppercase, lowercase and a number',
    }),
  );
