import { ApiError } from '@/lib/services/api-error';
import { loadErrorReason } from '@/lib/services/load-error';

export enum SupportErrorKey {
  TOO_MANY_OPEN = 'tooManyOpen',
  TOO_MUCH_FEEDBACK = 'tooMuchFeedback',
  CLOSED = 'closed'
}

const KEY_BY_CODE: ReadonlyMap<string, SupportErrorKey> = new Map([
  ['too_many_open_tickets', SupportErrorKey.TOO_MANY_OPEN],
  ['too_much_feedback', SupportErrorKey.TOO_MUCH_FEEDBACK],
  ['ticket_closed', SupportErrorKey.CLOSED]
]);

/** Message key in the `support` or `common` namespace. */
export function supportErrorKey(error: unknown): `support.errors.${SupportErrorKey}` | string {
  const known = error instanceof ApiError && error.code ? KEY_BY_CODE.get(error.code) : undefined;
  return known ? `support.errors.${known}` : `common.loadErrors.${loadErrorReason(error)}`;
}
