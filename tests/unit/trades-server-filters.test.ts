import { afterEach, describe, expect, it, mock, spyOn } from 'bun:test';
import { DEFAULT_FILTERS, toTradeListQuery } from '@/features/trades/ledger';
import { fetchTradesLedgerContext } from '@/features/trades/server/load-trade';
import { tradesService } from '@/features/trades/service';
import {
  TradeDateRange,
  TradeFetchStatus,
  TradeTypeFilterEnum,
  type TradesLedgerFilters
} from '@/features/trades/types';

const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
  mock.restore();
});

const TRADER = '0f8fad5b-d9cb-469f-a165-70867728950e';
const AGENT = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

describe('trade list request', () => {
  const viewer = { tenantId: 't1', tenantUserId: 'u1' } as Parameters<
    typeof tradesService.listTrades
  >[0];

  async function sentParams(filters: Partial<TradesLedgerFilters>) {
    let requested = '';
    globalThis.fetch = mock(async (url: string | URL | Request) => {
      requested = url.toString();
      return Response.json({ success: true, data: [] });
    }) as unknown as typeof fetch;
    await tradesService.listTrades(viewer, 20, undefined, {
      page: 1,
      pageSize: 20,
      ...toTradeListQuery({ ...DEFAULT_FILTERS, range: TradeDateRange.ALL, ...filters })
    });
    const {
      page: _page,
      page_size: _size,
      ...rest
    } = Object.fromEntries(new URL(requested, 'http://localhost').searchParams);
    return rest;
  }

  it('sends every ledger filter', async () => {
    expect(
      await sentParams({
        type: TradeTypeFilterEnum.CLAWBACK,
        query: ' Lan Pham ',
        traderId: TRADER,
        agentId: AGENT,
        account: '51234567',
        range: TradeDateRange.CUSTOM,
        from: '2026-12-01',
        to: '2026-12-02'
      })
    ).toEqual({
      from: '2026-11-30T17:00:00.000Z',
      to: '2026-12-02T17:00:00.000Z',
      type: 'CLAWBACK',
      search: 'Lan Pham',
      traderId: TRADER,
      agentId: AGENT,
      account: '51234567'
    });
  });

  it('asks for trades only by default, without ids the backend would refuse', async () => {
    expect(await sentParams({ traderId: 'broken', agentId: 'x' })).toEqual({ type: 'TRADE' });
  });
});

describe('fetchTradesLedgerContext', () => {
  it('asks for the filtered page and, apart from it, the newest trade', async () => {
    const list = spyOn(tradesService, 'listTrades').mockResolvedValue({
      status: TradeFetchStatus.OK,
      trades: []
    });
    await fetchTradesLedgerContext(20, 3, { ...DEFAULT_FILTERS, traderId: TRADER, query: 'XAU' });
    expect(list).toHaveBeenCalledTimes(2);
    expect(list.mock.calls[0]?.[3]).toMatchObject({
      page: 3,
      pageSize: 20,
      traderId: TRADER,
      search: 'XAU'
    });
    expect(list.mock.calls[1]?.slice(1)).toEqual([1, expect.anything()]);
  });

  it('tells no trades at all from a failed lookup', async () => {
    const list = spyOn(tradesService, 'listTrades');
    const page = { status: TradeFetchStatus.OK as const, trades: [] };
    list.mockResolvedValueOnce(page).mockResolvedValueOnce(page);
    expect(await fetchTradesLedgerContext()).toMatchObject({ latestAt: null });

    list
      .mockResolvedValueOnce(page)
      .mockResolvedValueOnce({ status: TradeFetchStatus.ERROR, message: 'down' });
    const failed = await fetchTradesLedgerContext();
    expect(failed).toMatchObject({ status: TradeFetchStatus.OK, latestAt: undefined });
  });
});
