import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { RequestUser } from '../types/request-user';
import { getRequest } from '../utils/request.util';

export const CurrentUser = createParamDecorator(
  (field: keyof RequestUser | undefined, context: ExecutionContext) => {
    const user = getRequest(context).user;
    return field ? user?.[field] : user;
  },
);
