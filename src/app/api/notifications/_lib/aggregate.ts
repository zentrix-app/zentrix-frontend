import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import type { InAppNotification } from '@/features/notifications/types';
import type { NotificationRequestContext } from './context';
import {
  mapPersistedNotification,
  mapTrade,
  mapWithdrawal,
  type RawNotification,
  type RawTrade,
  type RawWithdrawal
} from './mappers';

const UPSTREAM_TIMEOUT_MS = 3000;
const MAX_DERIVED_ITEMS = 5;

async function fetchItems<T>(url: string, headers: Record<string, string>): Promise<T[]> {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS) }).catch(
    () => null
  );
  if (!res || !res.ok) return [];
  const json = await res.json().catch(() => null);
  if (Array.isArray(json?.data)) return json.data;
  return Array.isArray(json) ? json : [];
}

/**
 * Aggregates the caller's persisted notifications, recent withdrawals and recent trades.
 * Items are appended incrementally so a mapping failure keeps earlier results.
 */
export async function collectNotifications(
  { headers, tenantId, userId }: NotificationRequestContext,
  out: InAppNotification[]
): Promise<void> {
  const notifUrl = SERVICE_CONFIGS.NOTIFICATION.baseUrl;
  const walletUrl = SERVICE_CONFIGS.WALLET.baseUrl;

  // notification-svc scopes the list to the bearer token
  const persisted = await fetchItems<RawNotification>(`${notifUrl}/api/v1/notifications`, headers);
  for (const n of persisted) out.push(mapPersistedNotification(n));

  // Wallet data needs a tenant membership in the token
  if (!tenantId || !userId) return;

  const withdrawals = await fetchItems<RawWithdrawal>(
    `${walletUrl}/api/v1/wallet/withdrawals?limit=${MAX_DERIVED_ITEMS}`,
    headers
  );
  for (const w of withdrawals.slice(0, MAX_DERIVED_ITEMS)) out.push(mapWithdrawal(w));

  const trades = await fetchItems<RawTrade>(
    `${walletUrl}/api/v1/wallet/trades/${encodeURIComponent(tenantId)}/${encodeURIComponent(userId)}?limit=${MAX_DERIVED_ITEMS}`,
    headers
  );
  for (const t of trades.slice(0, MAX_DERIVED_ITEMS)) out.push(mapTrade(t));
}

const toTime = (n: InAppNotification): number => new Date(n.createdAt).getTime();

export const sortNewestFirst = (items: InAppNotification[]): InAppNotification[] =>
  items.sort((a, b) => toTime(b) - toTime(a));
