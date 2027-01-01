export enum SsoErrorReason {
  CANCELLED = 'cancelled',
  EXPIRED = 'expired',
  REFUSED = 'refused',
  ALREADY_LINKED = 'alreadyLinked',
  RATE_LIMITED = 'rateLimited',
  UNAVAILABLE = 'unavailable',
  FAILED = 'failed'
}

const REASON_BY_STATUS: ReadonlyMap<number, SsoErrorReason> = new Map([
  [400, SsoErrorReason.EXPIRED],
  [401, SsoErrorReason.EXPIRED],
  [403, SsoErrorReason.REFUSED],
  [429, SsoErrorReason.RATE_LIMITED]
]);

// OAuth `error` values from the broker (RFC 6749 §4.1.2.1)
const REASON_BY_OAUTH_ERROR: ReadonlyMap<string, SsoErrorReason> = new Map([
  ['access_denied', SsoErrorReason.CANCELLED],
  ['server_error', SsoErrorReason.UNAVAILABLE],
  ['temporarily_unavailable', SsoErrorReason.UNAVAILABLE]
]);

/** Carries only a reason to translate; server and broker text never reaches the page. */
export class SsoError extends Error {
  constructor(readonly reason: SsoErrorReason) {
    super(`SSO ${reason}`);
    this.name = 'SsoError';
  }
}

export function reasonFromStatus(status: number): SsoErrorReason {
  if (status >= 500) return SsoErrorReason.UNAVAILABLE;
  return REASON_BY_STATUS.get(status) ?? SsoErrorReason.FAILED;
}

export function reasonFromOAuthError(error: string): SsoErrorReason {
  return REASON_BY_OAUTH_ERROR.get(error) ?? SsoErrorReason.FAILED;
}

export function ssoReasonOf(err: unknown): SsoErrorReason {
  return err instanceof SsoError ? err.reason : SsoErrorReason.FAILED;
}
