import {
  DEFAULT_TRADER_LABEL,
  DEFAULT_TRADING_ACCOUNT,
  ISO_DATE_LENGTH,
  LOTS_TO_VOLUME_MULTIPLIER,
  MONTHS_PER_QUARTER,
  TRANSACTION_ID_PREFIX
} from './constants';
import type { TradeDto } from './schema';
import type { ChartDataPoint, Transaction } from './types';

const MONTH_FORMAT_OPTIONS: Intl.DateTimeFormatOptions = { month: 'short' };
const MONTH_LOCALE = 'en-US';

/** May throw a RangeError on an unparseable `closeTime`; callers treat that as "source unusable". */
export function mapTradeToTransaction(trade: TradeDto): Transaction {
  const closeDate = trade.closeTime ? new Date(trade.closeTime) : new Date();
  const account = trade.tradingAccountNumber ? String(trade.tradingAccountNumber) : null;

  return {
    id: `${TRANSACTION_ID_PREFIX}${trade.ticket}`,
    userId: account ?? DEFAULT_TRADING_ACCOUNT,
    userLabel: account ? `Trader (${account})` : DEFAULT_TRADER_LABEL,
    volume: (Number(trade.lots) || 0) * LOTS_TO_VOLUME_MULTIPLIER,
    rebate: Number(trade.rebateUsd) || 0,
    createdAt: closeDate.toISOString().slice(0, ISO_DATE_LENGTH),
    quarter: `Q${Math.floor(closeDate.getMonth() / MONTHS_PER_QUARTER) + 1}`,
    month: closeDate.toLocaleString(MONTH_LOCALE, MONTH_FORMAT_OPTIONS),
    year: closeDate.getFullYear()
  };
}

export function filterByNode(transactions: Transaction[], nodeId?: string): Transaction[] {
  if (!nodeId) return transactions;
  const needle = nodeId.toLowerCase();
  return transactions.filter(
    (tx) => tx.userId === nodeId || tx.userLabel.toLowerCase().includes(needle)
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
  const byDay = new Map<string, ChartDataPoint>();
  for (const tx of transactions) {
    const point = byDay.get(tx.createdAt) ?? { name: tx.createdAt, volume: 0, profit: 0 };
    point.volume += tx.volume;
    point.profit += tx.rebate;
    byDay.set(tx.createdAt, point);
  }
  return Array.from(byDay.values());
}
