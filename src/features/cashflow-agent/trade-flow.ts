import { ROUTES } from '@/config/routes';
import { TRADE_TYPE_CLAWBACK } from '@/features/trades/constants';
import type { TradeListItem } from '@/features/trades/types';

const UNKNOWN_SYMBOL = 'OTHER';

export function toNumber(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * The trade with the viewer's own share as its amount. An older backend sends only the rebate
 * to share (F0) or the branch's part (F1).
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

export const networkNodeHref = (nodeId: string): string =>
  `${ROUTES.DASHBOARD.NETWORK}?node=${encodeURIComponent(nodeId)}`;
