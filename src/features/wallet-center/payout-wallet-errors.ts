import { ApiError } from '@/lib/services/api-error';

export enum PayoutWalletErrorCode {
  WRONG_CODE = 'wrongCode',
  EXPIRED = 'expired',
  ATTEMPTS_EXCEEDED = 'attemptsExceeded',
  NO_ACTIVE_CODE = 'noActiveCode',
  INVALID_ADDRESS = 'invalidAddress',
  EMAIL_NOT_VERIFIED = 'emailNotVerified',
  ADDRESS_REFUSED = 'addressRefused',
  CHECK_UNAVAILABLE = 'checkUnavailable',
  RESEND_TOO_SOON = 'resendTooSoon',
  DAILY_CODE_LIMIT = 'dailyCodeLimit',
  NO_SESSION = 'noSession',
  UNKNOWN = 'unknown'
}

const ERROR_BY_API_CODE: ReadonlyMap<string, PayoutWalletErrorCode> = new Map([
  ['address_sanctioned', PayoutWalletErrorCode.ADDRESS_REFUSED],
  ['address_screen_unavailable', PayoutWalletErrorCode.CHECK_UNAVAILABLE]
]);

// Most wallet-svc refusals here have no code, so they are matched by phrase
const ERROR_PHRASES: ReadonlyArray<readonly [PayoutWalletErrorCode, readonly string[]]> = [
  [PayoutWalletErrorCode.ATTEMPTS_EXCEEDED, ['quá 5 lần', 'too many']],
  [PayoutWalletErrorCode.EXPIRED, ['hết hạn', 'expired']],
  [PayoutWalletErrorCode.NO_ACTIVE_CODE, ['no active otp']],
  [PayoutWalletErrorCode.WRONG_CODE, ['không chính xác', 'invalid otp', 'incorrect']],
  [PayoutWalletErrorCode.INVALID_ADDRESS, ['invalid evm wallet address', 'wallet_address']],
  [PayoutWalletErrorCode.EMAIL_NOT_VERIFIED, ['email is not verified']],
  [PayoutWalletErrorCode.RESEND_TOO_SOON, ['đợi 1 phút']],
  [PayoutWalletErrorCode.DAILY_CODE_LIMIT, ['giới hạn mã otp']]
];

export function toPayoutWalletErrorCode(error: unknown): PayoutWalletErrorCode {
  if (error instanceof ApiError) {
    const known = error.code && ERROR_BY_API_CODE.get(error.code);
    if (known) return known;
  }
  const message = error instanceof Error ? error.message.toLowerCase() : '';
  const match = ERROR_PHRASES.find(([, phrases]) => phrases.some((p) => message.includes(p)));
  return match ? match[0] : PayoutWalletErrorCode.UNKNOWN;
}

// Errors after which the current code can no longer be used and a new one must be sent
export const CODE_DEAD_ERRORS: ReadonlySet<PayoutWalletErrorCode> = new Set([
  PayoutWalletErrorCode.EXPIRED,
  PayoutWalletErrorCode.ATTEMPTS_EXCEEDED,
  PayoutWalletErrorCode.NO_ACTIVE_CODE
]);
