import { ROUTES } from '@/config/routes';
import { TRADE_QUERY_KEYS, TRADE_TYPE_CLAWBACK } from '@/features/trades/constants';
import type { TradeListItem } from '@/features/trades/types';
import { PersonaTier } from '@/lib/view-persona';

const UNKNOWN_SYMBOL = 'OTHER';

export function toNumber(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * The trade with the viewer's own share as its amount. An older backend sends only the gross
 * rebate (F0) or the branch's part (F1).
 */
export const toOwnTrade = (trade: TradeListItem): TradeListItem =>
  trade.mine ? { ...trade, rebateUsd: trade.mine.amount } : trade;

export function isClawbackTrade(trade: TradeListItem): boolean {
  const typeUpper = (trade.type ?? '').toUpperCase();
  const statusUpper = (trade.status ?? '').toUpperCase();
  return (
    typeUpper.includes(TRADE_TYPE_CLAWBACK) ||
    statusUpper.includes(TRADE_TYPE_CLAWBACK) ||
    trade.rebateUsd < 0
  );
}

export const symbolOf = (trade: TradeListItem): string =>
  (trade.symbol || UNKNOWN_SYMBOL).toUpperCase();

export const tradesHref = (params: Record<string, string>): string =>
  `${ROUTES.DASHBOARD.TRADES}?${new URLSearchParams(params)}`;

export const networkNodeHref = (nodeId: string): string =>
  `${ROUTES.DASHBOARD.NETWORK}?node=${encodeURIComponent(nodeId)}`;

/** An F0 has a detail per member on the network page; an F1's list links to the trades. */
export const memberHref = (tier: PersonaTier, id: string): string =>
  tier === PersonaTier.F0 ? networkNodeHref(id) : tradesHref({ [TRADE_QUERY_KEYS.TRADER_ID]: id });
