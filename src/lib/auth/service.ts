import { ApiError, BaseService } from '@/lib/services/base.service';
import { parseResponse } from '@/lib/services/parse';
import { sessionResponseSchema } from './schema';
import type { AuthUser } from './types';

const AUTH_API_PATH = '/api/auth';
const HTTP_OK = 200;

export interface SessionSnapshot {
  status: number;
  // Null when the BFF refused or sent no usable profile
  user: AuthUser | null;
}

export class AuthService extends BaseService {
  constructor() {
    super(AUTH_API_PATH);
  }

  /** A refusal is an answer, because its status decides the access; only a network failure throws. */
  async getSession(): Promise<SessionSnapshot> {
    try {
      const raw = await this.get<unknown>('/me');
      return { status: HTTP_OK, user: parseResponse(sessionResponseSchema, raw, 'session').user };
    } catch (err) {
      if (!(err instanceof ApiError)) throw err;
      return { status: err.statusCode, user: null };
    }
  }
}

export const authService = new AuthService();
