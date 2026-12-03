import { registerDecorator, ValidationOptions } from 'class-validator';
import { MatchConstraint } from './match.constraint';

export function Match(property: string, validationOptions?: ValidationOptions) {
  return (target: object, propertyName: string) => {
    registerDecorator({
      target: target.constructor,
      propertyName,
      options: validationOptions,
      constraints: [property],
      validator: MatchConstraint,
    });
  };
}
