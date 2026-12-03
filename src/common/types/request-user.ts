import { Role } from '../enums/role.enum';

export interface RequestUser {
  id: string;
  email: string;
  role: Role;
  sessionId: string;
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: RequestUser;
  }
}
