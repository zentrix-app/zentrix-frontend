import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { NoticeKind, type InAppNotification } from '@/features/notifications/types';
import type { NotificationRequestContext } from './context';
import {
  CLAWBACK_TYPE,
  mapPersistedNotification,
  mapTrade,
  mapWithdrawal,
  type RawNotification,
  type RawTrade,
  type RawWithdrawal
} from './mappers';

const UPSTREAM_TIMEOUT_MS = 3000;
const MAX_DERIVED_ITEMS = 5;

const HTTP_UNAUTHORIZED = 401;
const HTTP_FORBIDDEN = 403;
const HTTP_UNAVAILABLE = 503;
const REFUSALS: ReadonlySet<number> = new Set([HTTP_UNAUTHORIZED, HTTP_FORBIDDEN]);

// Notices that already tell the final result of a withdrawal
const RESULT_NOTICES: ReadonlySet<unknown> = new Set([
  NoticeKind.WITHDRAWAL_REJECTED,
  NoticeKind.WITHDRAWAL_FAILED,
  NoticeKind.PAYOUT_RECEIPT
]);
const CLAWBACK_NOTICES: ReadonlySet<unknown> = new Set([NoticeKind.CLAWBACK]);
// Id of a clawback the broker gave none: this prefix and the ticket of the trade, which is the notice's ref
const CLAWBACK_ID_PREFIX = /^CB-\d{4}-\d{2}-\d{2}-/;

/** What the inbox already covers, so an item derived from wallet data does not repeat it. */
function refsOf(notices: RawNotification[], kinds: ReadonlySet<unknown>): ReadonlySet<unknown> {
  return new Set(notices.filter((n) => kinds.has(n.metadata?.kind)).map((n) => n.metadata?.ref));
}

/** A failure the caller must see: an empty 200 would pass for an empty inbox. */
export class NotificationSourceError extends Error {
  constructor(readonly status: number) {
    super(`Notification source answered ${status}`);
    this.name = 'NotificationSourceError';
  }
}

async function fetchItems<T>(
  url: string,
  headers: Record<string, string>,
  { required = false } = {}
): Promise<T[]> {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS) }).catch(
    () => null
  );
  if (!res?.ok) {
    const status = res?.status ?? HTTP_UNAVAILABLE;
    // Wallet items are extra: an outage there still leaves the inbox itself
    if (required || REFUSALS.has(status)) throw new NotificationSourceError(status);
    return [];
  }
  const json = await res.json().catch(() => null);
  if (Array.isArray(json?.data)) return json.data;
  return Array.isArray(json) ? json : [];
}

/**
 * Aggregates the caller's persisted notifications, recent withdrawals and recent trades.
 * Items are appended incrementally so a mapping failure keeps earlier results.
 */
export async function collectNotifications(
  { headers, tenantId, userId, role }: NotificationRequestContext,
  out: InAppNotification[]
): Promise<void> {
  const notifUrl = SERVICE_CONFIGS.NOTIFICATION.baseUrl;
  const walletUrl = SERVICE_CONFIGS.WALLET.baseUrl;

  // notification-svc scopes the list to the bearer token
  const persisted = await fetchItems<RawNotification>(`${notifUrl}/api/v1/notifications`, headers, {
    required: true
  });
  for (const n of persisted) out.push(mapPersistedNotification(n, role));
  const settledWithdrawals = refsOf(persisted, RESULT_NOTICES);
  const clawbackNotices = refsOf(persisted, CLAWBACK_NOTICES);

  // Wallet data needs a tenant membership in the token
  if (!tenantId || !userId) return;

  const withdrawals = await fetchItems<RawWithdrawal>(
    `${walletUrl}/api/v1/wallet/withdrawals?limit=${MAX_DERIVED_ITEMS}`,
    headers
  );
  for (const w of withdrawals.slice(0, MAX_DERIVED_ITEMS)) {
    if (!settledWithdrawals.has(w.id)) out.push(mapWithdrawal(w));
  }

  const trades = await fetchItems<RawTrade>(
    `${walletUrl}/api/v1/wallet/trades/${encodeURIComponent(tenantId)}/${encodeURIComponent(userId)}?limit=${MAX_DERIVED_ITEMS}`,
    headers
  );
  for (const t of trades.slice(0, MAX_DERIVED_ITEMS)) {
    const tradeTicket = String(t.ticket).replace(CLAWBACK_ID_PREFIX, '');
    if (t.type === CLAWBACK_TYPE && clawbackNotices.has(tradeTicket)) continue;
    // A zero slice (e.g. a trade closed before linking) paid the viewer nothing
    if (Number(t.rebateUsd)) out.push(mapTrade(t, role));
  }
}

const toTime = (n: InAppNotification): number => new Date(n.createdAt).getTime();

export const sortNewestFirst = (items: InAppNotification[]): InAppNotification[] =>
  items.sort((a, b) => toTime(b) - toTime(a));
