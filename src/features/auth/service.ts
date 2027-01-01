import { ApiError, BaseService } from '@/lib/services/base.service';
import { parseResponse } from '@/lib/services/parse';
import { SSO_API_PATH } from './constants';
import { ssoAuthorizationSchema } from './schema';
import { reasonFromStatus, SsoError, SsoErrorReason } from './sso-error';
import type { SsoAuthorization, SsoAuthorizePayload, SsoCallbackPayload } from './types';

const CONFLICT_STATUS = 409;

/** Keeps only the reason, so server text never reaches the page. */
function toSsoError(err: unknown): SsoError {
  return new SsoError(
    err instanceof ApiError ? reasonFromStatus(err.statusCode) : SsoErrorReason.UNAVAILABLE
  );
}

export class SsoService extends BaseService {
  constructor() {
    super(SSO_API_PATH);
  }

  async authorize(payload: SsoAuthorizePayload): Promise<SsoAuthorization> {
    try {
      const raw = await this.post<unknown>('/authorize', payload);
      return parseResponse(ssoAuthorizationSchema, raw, 'SSO authorize');
    } catch (err) {
      throw toSsoError(err);
    }
  }

  /** The BFF answers with session cookies, so there is no body to read. */
  async exchangeCode(payload: SsoCallbackPayload): Promise<void> {
    try {
      await this.post<unknown>('/callback', payload);
    } catch (err) {
      // Only here: a 409 from /authorize is a broker setup fault, not about this person's email
      if (err instanceof ApiError && err.statusCode === CONFLICT_STATUS) {
        throw new SsoError(SsoErrorReason.ALREADY_LINKED);
      }
      throw toSsoError(err);
    }
  }
}

export const ssoService = new SsoService();
