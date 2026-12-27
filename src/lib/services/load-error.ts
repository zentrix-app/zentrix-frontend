import { API_ERROR_DIGEST_PREFIX } from './api-error';

export enum LoadErrorReason {
  SESSION_ENDED = 'sessionEnded',
  REFUSED = 'refused',
  RATE_LIMITED = 'rateLimited',
  UNAVAILABLE = 'unavailable',
  GENERIC = 'generic'
}

const HTTP_SERVER_ERROR = 500;

const REASON_BY_STATUS: ReadonlyMap<number, LoadErrorReason> = new Map([
  [401, LoadErrorReason.SESSION_ENDED],
  [403, LoadErrorReason.REFUSED],
  [429, LoadErrorReason.RATE_LIMITED]
]);

function statusOf(error: unknown): number | null {
  if (typeof error !== 'object' || error === null) return null;
  const { statusCode, digest } = error as { statusCode?: unknown; digest?: unknown };
  if (typeof statusCode === 'number') return statusCode;
  // Next.js hides the message of a server error from the browser, but keeps its digest
  if (typeof digest !== 'string' || !digest.startsWith(API_ERROR_DIGEST_PREFIX)) return null;
  return Number.parseInt(digest.slice(API_ERROR_DIGEST_PREFIX.length), 10) || null;
}

/** A reason to translate; the raw message never reaches the page. */
export function loadErrorReason(error: unknown): LoadErrorReason {
  const status = statusOf(error);
  if (status === null) return LoadErrorReason.GENERIC;
  if (status >= HTTP_SERVER_ERROR) return LoadErrorReason.UNAVAILABLE;
  return REASON_BY_STATUS.get(status) ?? LoadErrorReason.GENERIC;
}

/** Key in `common` for a save or send that failed; the generic load text would not fit there. */
export function actionErrorKey(error: unknown): string {
  const reason = loadErrorReason(error);
  return reason === LoadErrorReason.GENERIC ? 'actionFailed' : `loadErrors.${reason}`;
}
