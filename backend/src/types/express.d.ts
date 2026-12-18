import type { IAuthenticatedUser } from '@/types/auth.types';

declare global {
  namespace Express {
    interface Request {
      auth?: IAuthenticatedUser;
    }
  }
}

export {};