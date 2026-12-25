import { afterEach, describe, expect, it, mock, spyOn } from 'bun:test';
import { DEFAULT_FILTERS, toTradeListQuery } from '@/features/trades/ledger';
import { fetchTradesLedgerContext } from '@/features/trades/server/load-trade';
import { tradesService } from '@/features/trades/service';
import {
  TradeFetchStatus,
  TradeTypeFilterEnum,
  type TradeListItem,
  type TradesListFetchResult
} from '@/features/trades/types';

const TRADE: TradeListItem = {
  ticket: '1001',
  symbol: 'XAUUSD',
  lots: 1,
  type: 'TRADE',
  rebateUsd: 10,
  status: 'PROCESSED',
  closeTime: '2026-10-20T12:00:00Z',
  tradingAccountNumber: '51234567'
};
const CLAWBACK = TradeTypeFilterEnum.CLAWBACK;
const ALL = TradeTypeFilterEnum.ALL;

const ok = (trades: TradeListItem[], total = trades.length): TradesListFetchResult => ({
  status: TradeFetchStatus.OK,
  trades,
  pagination: { page: 1, page_size: 20, total_items: total, total_pages: total ? 1 : 0 }
});

const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
  mock.restore();
});

describe('toTradeListQuery', () => {
  it.each([
    ['EURUSD', { type: ALL, symbol: 'EURUSD' }],
    [' xauusd.m ', { type: ALL, symbol: 'xauusd.m' }],
    ['BTCUSDT', { type: ALL, symbol: 'BTCUSDT' }],
    ['88812345', { type: ALL, search: '88812345' }],
    // Partial pairs and names must not become an exact symbol match
    ['XAU', { type: ALL }],
    ['Nguyen', { type: ALL }],
    ['', { type: ALL }]
  ])('maps %p to what the backend can match', (query, expected) => {
    expect(toTradeListQuery({ ...DEFAULT_FILTERS, query })).toEqual(expected);
  });
});

describe('listTrades query string', () => {
  it('sends only parameters wallet-svc supports', async () => {
    let requested = '';
    globalThis.fetch = mock(async (url: string | URL | Request) => {
      requested = url.toString();
      return Response.json({ success: true, data: [] });
    }) as unknown as typeof fetch;

    const viewer = { tenantId: 't1', tenantUserId: 'u1' } as Parameters<
      typeof tradesService.listTrades
    >[0];
    await tradesService.listTrades(viewer, 20, undefined, {
      page: 1,
      pageSize: 20,
      ...toTradeListQuery({
        type: CLAWBACK,
        query: 'EURUSD',
        traderId: 'a',
        agentId: 'b',
        account: 'c'
      })
    });

    const params = new URL(requested, 'http://localhost').searchParams;
    expect(Object.fromEntries(params)).toEqual({
      page: '1',
      page_size: '20',
      type: 'CLAWBACK',
      symbol: 'EURUSD'
    });
  });
});

describe('fetchTradesLedgerContext', () => {
  const load = (query: string, page = 1) =>
    fetchTradesLedgerContext(20, page, { ...DEFAULT_FILTERS, type: CLAWBACK, query });

  it('reloads without the text when the backend finds nothing, keeping the type', async () => {
    const list = spyOn(tradesService, 'listTrades')
      .mockResolvedValueOnce(ok([]))
      .mockResolvedValueOnce(ok([TRADE]));

    expect(await load('51234567')).toMatchObject({ trades: [{ ticket: '1001' }] });
    expect(list.mock.calls.map((call) => call[3])).toEqual([
      { type: CLAWBACK, search: '51234567', page: 1, pageSize: 20 },
      { type: CLAWBACK, page: 1, pageSize: 20 }
    ]);
  });

  it('asks once when there are matches, no text, or the page is past the last match', async () => {
    const list = spyOn(tradesService, 'listTrades').mockResolvedValue(ok([TRADE]));
    await load('1001');
    expect(list).toHaveBeenCalledTimes(1);

    list.mockResolvedValue(ok([]));
    await load('');
    expect(list).toHaveBeenCalledTimes(2);

    list.mockResolvedValue(ok([], 5));
    await load('1001', 9);
    expect(list).toHaveBeenCalledTimes(3);
  });

  it('passes a failure through without retrying', async () => {
    const list = spyOn(tradesService, 'listTrades').mockResolvedValue({
      status: TradeFetchStatus.UNAUTHORIZED
    });
    expect(await load('1001')).toEqual({ status: TradeFetchStatus.UNAUTHORIZED });
    expect(list).toHaveBeenCalledTimes(1);
  });
});
