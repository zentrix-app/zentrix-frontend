import {
  DEFAULT_TRADER_LABEL,
  ISO_DATE_LENGTH,
  MONTHS_PER_QUARTER,
  TRANSACTION_ID_PREFIX
} from './constants';
import { isInPeriod } from './period';
import type { TradeDto } from './schema';
import type { ChartDataPoint, Period, Transaction } from './types';

const MONTH_FORMAT_OPTIONS: Intl.DateTimeFormatOptions = { month: 'short' };
const MONTH_LOCALE = 'en-US';

function toNumber(value: unknown): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

function toCloseDate(trade: TradeDto): Date | null {
  if (trade.closeTime == null) return null;
  const date = new Date(trade.closeTime);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Maps a trade closed at `closeDate`; volume stays in lots. */
function mapTradeToTransaction(trade: TradeDto, closeDate: Date): Transaction {
  const account = trade.tradingAccountNumber ? String(trade.tradingAccountNumber) : null;

  return {
    id: `${TRANSACTION_ID_PREFIX}${trade.ticket}`,
    userId: account ?? '',
    tenantUserId: trade.tenant_user_id ?? undefined,
    userLabel: account ? `Trader (${account})` : DEFAULT_TRADER_LABEL,
    volume: toNumber(trade.lots),
    rebate: toNumber(trade.rebateUsd),
    createdAt: closeDate.toISOString().slice(0, ISO_DATE_LENGTH),
    quarter: `Q${Math.floor(closeDate.getMonth() / MONTHS_PER_QUARTER) + 1}`,
    month: closeDate.toLocaleString(MONTH_LOCALE, MONTH_FORMAT_OPTIONS),
    year: closeDate.getFullYear()
  };
}

/** Keeps trades closed inside the period; undated trades are dropped, never re-dated to now. */
export function mapTrades(
  trades: TradeDto[],
  period: Period,
  now: Date = new Date()
): Transaction[] {
  return trades.flatMap((trade) => {
    const closeDate = toCloseDate(trade);
    return closeDate && isInPeriod(closeDate, period, now)
      ? [mapTradeToTransaction(trade, closeDate)]
      : [];
  });
}

export function filterByNode(
  transactions: Transaction[],
  nodeId?: string,
  allowedNodeIds?: ReadonlySet<string>
): Transaction[] {
  if (!nodeId) return transactions;
  const targetIds = allowedNodeIds && allowedNodeIds.size > 0 ? allowedNodeIds : new Set([nodeId]);
  const needle = nodeId.toLowerCase();
  return transactions.filter(
    (tx) =>
      (tx.tenantUserId && targetIds.has(tx.tenantUserId)) ||
      tx.userId === nodeId ||
      tx.userLabel.toLowerCase().includes(needle)
  );
}

export function filterBySearch(transactions: Transaction[], search?: string): Transaction[] {
  const query = search?.trim().toLowerCase();
  if (!query) return transactions;
  return transactions.filter(
    (tx) => tx.id.toLowerCase().includes(query) || tx.userLabel.toLowerCase().includes(query)
  );
}

/** Aggregates volume and rebate per calendar day, preserving first-seen day order. */
export function buildDailyChart(transactions: Transaction[]): ChartDataPoint[] {
  const byDay = new Map<string, Required<ChartDataPoint>>();
  for (const tx of transactions) {
    const point = byDay.get(tx.createdAt) ?? { name: tx.createdAt, volume: 0, profit: 0 };
    point.volume += tx.volume;
    point.profit += tx.rebate;
    byDay.set(tx.createdAt, point);
  }
  return Array.from(byDay.values());
}
