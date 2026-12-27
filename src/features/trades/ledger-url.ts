import { ROUTES } from '@/config/routes';
import { TRADE_PAGE_SIZES, TRADE_QUERY_KEYS, TRADE_TYPE_ALL } from './constants';
import { DEFAULT_DATE_RANGE, parseDateRange } from './date-range';
import { DEFAULT_FILTERS } from './ledger';
import {
  TradeDateRange,
  TradeTypeFilterEnum,
  type TradeListItem,
  type TradesLedgerFilters,
  type TradesLedgerPosition
} from './types';

const VALID_TYPE_FILTERS: ReadonlyMap<string, TradeTypeFilterEnum> = new Map([
  // Links from before the list was net of recalls
  [TRADE_TYPE_ALL, TradeTypeFilterEnum.TRADE],
  [TradeTypeFilterEnum.TRADE, TradeTypeFilterEnum.TRADE],
  [TradeTypeFilterEnum.CLAWBACK, TradeTypeFilterEnum.CLAWBACK]
]);

export function parseTypeFilter(raw: string): TradeTypeFilterEnum | null {
  return VALID_TYPE_FILTERS.get(raw.trim().toUpperCase()) ?? null;
}

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0]?.trim() ?? '';
  return value?.trim() ?? '';
}

export function parseTradesLedgerFilters(
  raw?: Record<string, string | string[] | undefined>
): TradesLedgerFilters {
  if (!raw) return { ...DEFAULT_FILTERS };
  return {
    traderId: readParam(raw[TRADE_QUERY_KEYS.TRADER_ID]),
    agentId: readParam(raw[TRADE_QUERY_KEYS.AGENT_ID]),
    account: readParam(raw[TRADE_QUERY_KEYS.ACCOUNT]),
    type: parseTypeFilter(readParam(raw[TRADE_QUERY_KEYS.TYPE])) ?? DEFAULT_FILTERS.type,
    query: readParam(raw[TRADE_QUERY_KEYS.QUERY]),
    range: parseDateRange(readParam(raw[TRADE_QUERY_KEYS.RANGE])) ?? DEFAULT_DATE_RANGE,
    from: readParam(raw[TRADE_QUERY_KEYS.FROM]),
    to: readParam(raw[TRADE_QUERY_KEYS.TO])
  };
}

export function parsePageSize(raw: string): number | null {
  const size = Number(raw);
  return TRADE_PAGE_SIZES.includes(size) ? size : null;
}

export function parseAsOf(raw: string): string | null {
  const time = Date.parse(raw);
  return Number.isNaN(time) ? null : new Date(time).toISOString();
}

/** An unusable value falls back to the first page, the default size or the latest trades. */
export function parseLedgerPosition(
  raw: Record<string, string | string[] | undefined> = {}
): Required<Pick<TradesLedgerPosition, 'page' | 'size'>> & Pick<TradesLedgerPosition, 'asOf'> {
  const page = Number.parseInt(readParam(raw[TRADE_QUERY_KEYS.PAGE]), 10);
  return {
    page: page > 0 ? page : 1,
    size: parsePageSize(readParam(raw[TRADE_QUERY_KEYS.SIZE])) ?? TRADE_PAGE_SIZES[0],
    asOf: parseAsOf(readParam(raw[TRADE_QUERY_KEYS.AS_OF])) ?? undefined
  };
}

export function buildTradesFilterSearchParams(filters: TradesLedgerFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.traderId) params.set(TRADE_QUERY_KEYS.TRADER_ID, filters.traderId);
  if (filters.agentId) params.set(TRADE_QUERY_KEYS.AGENT_ID, filters.agentId);
  if (filters.account) params.set(TRADE_QUERY_KEYS.ACCOUNT, filters.account);
  if (filters.type !== DEFAULT_FILTERS.type) params.set(TRADE_QUERY_KEYS.TYPE, filters.type);
  if (filters.query.trim()) params.set(TRADE_QUERY_KEYS.QUERY, filters.query.trim());
  if (filters.range !== DEFAULT_DATE_RANGE) params.set(TRADE_QUERY_KEYS.RANGE, filters.range);
  if (filters.range === TradeDateRange.CUSTOM) {
    if (filters.from) params.set(TRADE_QUERY_KEYS.FROM, filters.from);
    if (filters.to) params.set(TRADE_QUERY_KEYS.TO, filters.to);
  }
  return params;
}

export function tradesLedgerHref(
  filters: TradesLedgerFilters,
  { page = 1, size = TRADE_PAGE_SIZES[0], asOf }: TradesLedgerPosition = {}
): string {
  const params = buildTradesFilterSearchParams(filters);
  if (page > 1) params.set(TRADE_QUERY_KEYS.PAGE, String(page));
  if (size !== TRADE_PAGE_SIZES[0]) params.set(TRADE_QUERY_KEYS.SIZE, String(size));
  if (asOf) params.set(TRADE_QUERY_KEYS.AS_OF, asOf);
  const query = params.toString();
  return query ? `${ROUTES.DASHBOARD.TRADES}?${query}` : ROUTES.DASHBOARD.TRADES;
}

/**
 * Where later pages are cut off: just after the newest trade of the first page. Brokers may send a
 * whole day at once, so trades that arrive later can have closed well before now.
 */
export function snapshotTime(trades: TradeListItem[], page: number, now: Date): string {
  const newest = Math.max(...trades.map((trade) => Date.parse(trade.closeTime) || 0), 0);
  // Any other page does not hold the newest trade
  return (page === 1 && newest > 0 ? new Date(newest + 1) : now).toISOString();
}
