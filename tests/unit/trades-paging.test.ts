import { describe, expect, it } from 'bun:test';
import { pageWindow } from '@/components/zentrix/pagination-window';
import { customDatesFor } from '@/features/trades/date-range';
import { DEFAULT_FILTERS, toTradeListQuery } from '@/features/trades/ledger';
import {
  parseLedgerPosition,
  parseTradesLedgerFilters,
  snapshotTime,
  tradesLedgerHref
} from '@/features/trades/ledger-url';
import { tradesHref, withAllTime } from '@/features/trades/links';
import { TradeDateRange, type TradeListItem } from '@/features/trades/types';

// 27 Dec 01:30 in Vietnam, still 26 Dec in UTC
const AS_OF = '2026-12-26T18:30:00.000Z';
const TODAY_START = '2026-12-26T17:00:00.000Z';

const RANGE_CASES = [
  [TradeDateRange.TODAY, TODAY_START, AS_OF],
  [TradeDateRange.YESTERDAY, '2026-12-25T17:00:00.000Z', TODAY_START],
  [TradeDateRange.LAST_7_DAYS, '2026-12-20T17:00:00.000Z', AS_OF],
  [TradeDateRange.LAST_30_DAYS, '2026-11-27T17:00:00.000Z', AS_OF],
  [TradeDateRange.ALL, undefined, AS_OF]
] as const;

function period(patch: Partial<typeof DEFAULT_FILTERS>, asOf?: string) {
  const { from, to } = toTradeListQuery({ ...DEFAULT_FILTERS, ...patch }, asOf, new Date(AS_OF));
  return [from, to];
}

describe('ledger date range', () => {
  it.each(RANGE_CASES)('reads %s in Vietnam days', (range, from, to) => {
    expect(period({ range }, AS_OF)).toEqual([from, to]);
  });

  it('counts days from now, not from a cut-off days ago', () => {
    const cutOff = '2026-12-24T23:59:57.000Z';
    expect(period({ range: TradeDateRange.LAST_7_DAYS }, cutOff)).toEqual([
      '2026-12-20T17:00:00.000Z',
      cutOff
    ]);
  });

  it('covers both custom days, in either order, and leaves an open end open', () => {
    const range = TradeDateRange.CUSTOM;
    const days = ['2026-11-30T17:00:00.000Z', '2026-12-05T17:00:00.000Z'];
    expect(period({ range, from: '2026-12-01', to: '2026-12-05' })).toEqual(days);
    expect(period({ range, from: '2026-12-05', to: '2026-12-01' })).toEqual(days);
    expect(period({ range, from: '2026-12-01' })).toEqual([days[0], undefined]);
    expect(period({ range, from: 'x', to: '2026-99-99' })).toEqual([undefined, undefined]);
  });

  it('never reads past the snapshot', () => {
    const custom = { range: TradeDateRange.CUSTOM, from: '2026-12-01', to: '2026-12-31' };
    expect(period(custom, AS_OF)[1]).toBe(AS_OF);
  });

  it('starts a custom range on the days shown before', () => {
    const now = new Date(AS_OF);
    const of = (range: TradeDateRange) => customDatesFor({ ...DEFAULT_FILTERS, range }, now);
    expect(of(TradeDateRange.YESTERDAY)).toEqual({ from: '2026-12-26', to: '2026-12-26' });
    expect(of(TradeDateRange.LAST_7_DAYS)).toEqual({ from: '2026-12-21', to: '2026-12-27' });
    expect(of(TradeDateRange.ALL)).toEqual({ from: '', to: '2026-12-27' });
  });
});

describe('ledger links', () => {
  it('survives a round trip through the URL', () => {
    const filters = {
      ...DEFAULT_FILTERS,
      query: 'XAU',
      range: TradeDateRange.CUSTOM,
      from: '2026-12-01',
      to: '2026-12-05'
    };
    const position = { page: 3, size: 50, asOf: AS_OF };
    const href = tradesLedgerHref(filters, position);
    const raw = Object.fromEntries(new URL(href, 'http://x').searchParams);
    expect(parseTradesLedgerFilters(raw)).toEqual(filters);
    expect(parseLedgerPosition(raw)).toEqual(position);
    expect(tradesLedgerHref(DEFAULT_FILTERS)).toBe('/dashboard/trades');
  });

  it('ignores broken positions', () => {
    const position = parseLedgerPosition({ page: '-2', size: '5000', asOf: 'soon' });
    expect(position).toEqual({ page: 1, size: 20, asOf: undefined });
  });

  it('opens the whole history from other pages', () => {
    expect(tradesHref({ traderId: 'a' })).toBe('/dashboard/trades?traderId=a&range=all');
    expect(withAllTime('/dashboard/trades?q=XAUUSD')).toBe('/dashboard/trades?q=XAUUSD&range=all');
    expect(withAllTime('/dashboard/trades?range=30d')).toBe('/dashboard/trades?range=30d');
    for (const other of ['/dashboard/trades/88812345', '/dashboard/wallet', '']) {
      expect(withAllTime(other)).toBe(other);
    }
  });

  it('cuts later pages off right after the newest trade of the first one', () => {
    const now = new Date(AS_OF);
    const rows = [
      { closeTime: '2026-12-25T23:59:56.975808Z' },
      { closeTime: '2026-12-25T23:58:00Z' }
    ] as TradeListItem[];
    expect(snapshotTime(rows, 1, now)).toBe('2026-12-25T23:59:56.976Z');
    expect(snapshotTime(rows, 3, now)).toBe(AS_OF);
    expect(snapshotTime([], 1, now)).toBe(AS_OF);
  });
});

describe('page numbers', () => {
  it.each([
    [1, 1, [1]],
    [4, 7, [1, 2, 3, 4, 5, 6, 7]],
    [1, 4881, [1, 2, null, 4881]],
    [4, 4881, [1, 2, 3, 4, 5, null, 4881]],
    [100, 4881, [1, null, 99, 100, 101, null, 4881]],
    [4881, 4881, [1, null, 4880, 4881]]
  ])('page %d of %d', (page, total, expected) => {
    expect(pageWindow(page, total)).toEqual(expected);
  });
});
