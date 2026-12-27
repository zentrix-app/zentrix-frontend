import { TradeDateRange, type TradesLedgerFilters } from './types';

// Vietnam has no daylight saving; the backend reads a bare date as UTC, so exact times are sent
const VIETNAM_OFFSET = '+07:00';
const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const DAY_KEY_LENGTH = 10;
const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

export const DEFAULT_DATE_RANGE = TradeDateRange.LAST_7_DAYS;

const DATE_RANGES: ReadonlyMap<string, TradeDateRange> = new Map(
  Object.values(TradeDateRange).map((range) => [range, range])
);

// First day of each rolling range, counted back from today, today included
const DAYS_BACK: ReadonlyMap<TradeDateRange, number> = new Map([
  [TradeDateRange.TODAY, 0],
  [TradeDateRange.YESTERDAY, 1],
  [TradeDateRange.LAST_7_DAYS, 6],
  [TradeDateRange.LAST_30_DAYS, 29]
]);

export interface TradePeriod {
  from?: Date;
  // Exclusive
  to?: Date;
}

export function parseDateRange(raw: string): TradeDateRange | null {
  return DATE_RANGES.get(raw) ?? null;
}

/** The Vietnam calendar day of a moment as yyyy-mm-dd. */
export function dayKeyOf(moment: Date, daysBack = 0): string {
  return new Date(moment.getTime() + VIETNAM_OFFSET_MS - daysBack * DAY_MS)
    .toISOString()
    .slice(0, DAY_KEY_LENGTH);
}

function startOfDay(dayKey: string): Date | undefined {
  if (!DAY_KEY.test(dayKey)) return undefined;
  const start = new Date(`${dayKey}T00:00:00${VIETNAM_OFFSET}`);
  return Number.isNaN(start.getTime()) ? undefined : start;
}

const nextDay = (start: Date | undefined) => start && new Date(start.getTime() + DAY_MS);

/** The close times a range covers, in Vietnam days; an open end is left out. */
export function resolvePeriod(
  { range, from, to }: Pick<TradesLedgerFilters, 'range' | 'from' | 'to'>,
  now: Date
): TradePeriod {
  if (range === TradeDateRange.CUSTOM) {
    const [first, last] = from && to && from > to ? [to, from] : [from, to];
    return { from: startOfDay(first), to: nextDay(startOfDay(last)) };
  }
  const daysBack = DAYS_BACK.get(range);
  if (daysBack === undefined) return {};
  return {
    from: startOfDay(dayKeyOf(now, daysBack)),
    to: range === TradeDateRange.YESTERDAY ? startOfDay(dayKeyOf(now)) : undefined
  };
}

/** Dates to start a custom range from, so picking "custom" does not change the list yet. */
export function customDatesFor(
  filters: Pick<TradesLedgerFilters, 'range' | 'from' | 'to'>,
  now: Date
): Pick<TradesLedgerFilters, 'from' | 'to'> {
  const period = resolvePeriod(filters, now);
  return {
    from: period.from ? dayKeyOf(period.from) : '',
    to: dayKeyOf(period.to ? new Date(period.to.getTime() - 1) : now)
  };
}
