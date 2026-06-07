import { AuthenticatedUser } from '../proxy/proxy.service';

// src/types/express.d.ts
declare global {
  namespace Express {
    interface User {
      id?: number;
      sub?: number;
      email: string;
      roles: string[];
    }
  }
}

export {};
