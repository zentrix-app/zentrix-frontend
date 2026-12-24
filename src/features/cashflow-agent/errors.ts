import { ApiError } from '@/lib/services/api-error';
import { CashflowErrorKind } from './enums';

const HTTP_FORBIDDEN = 403;
const HTTP_TOO_MANY_REQUESTS = 429;
const HTTP_SERVER_ERROR = 500;
const MAX_RETRIES = 3;

// ai-svc message when the ai_cashflow flag is off; other 403s mean the account may not use it
const TURNED_OFF_PATTERN = /AI cashflow is turned off/i;

export function cashflowErrorKind(error: unknown): CashflowErrorKind {
  if (!(error instanceof ApiError)) return CashflowErrorKind.GENERIC;
  if (error.statusCode === HTTP_TOO_MANY_REQUESTS) return CashflowErrorKind.RATE_LIMITED;
  if (error.statusCode === HTTP_FORBIDDEN && TURNED_OFF_PATTERN.test(error.message)) {
    return CashflowErrorKind.DISABLED;
  }
  return CashflowErrorKind.GENERIC;
}

// Repeating a request the server refused only burns the rate limit
export function shouldRetryCashflow(failureCount: number, error: unknown): boolean {
  const refused = error instanceof ApiError && error.statusCode < HTTP_SERVER_ERROR;
  return !refused && failureCount < MAX_RETRIES;
}
