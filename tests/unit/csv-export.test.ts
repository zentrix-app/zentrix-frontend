import { afterEach, describe, expect, it, mock, setSystemTime } from 'bun:test';
import { toCsv } from '@/lib/csv';
import { ApiError } from '@/lib/services/api-error';
import { fetchAllPages } from '@/lib/services/fetch-all-pages';
import { branchExportColumns } from '@/features/network/export';
import type { BranchTrader } from '@/features/network/types';
import { loadTradesForExport, tradeExportColumns } from '@/features/trades/export';
import { DEFAULT_FILTERS } from '@/features/trades/ledger';
import {
  TradeMemberTierEnum,
  TradeScope,
  TradeTypeFilterEnum,
  type TradeListItem
} from '@/features/trades/types';

const key = (name: string) => name;
const cell = (value: string | number | null) =>
  toCsv([{ header: 'h', value: () => value }], [null]).slice('\uFEFFh\r\n'.length, -2);

describe('toCsv', () => {
  it('starts with a byte order mark so Excel reads Vietnamese letters', () => {
    expect(toCsv([{ header: 'Tên', value: () => 'Đỗ' }], [null])).toBe('\uFEFFTên\r\nĐỗ\r\n');
  });

  it.each(['=1+1', '+84', '-2+3', '@SUM(A1)', ' =1', '\t=1', '＝1'])(
    'keeps %j from running as a formula',
    (text) => {
      expect(cell(text).replace(/^"/, '').startsWith("'")).toBe(true);
    }
  );

  it('keeps real negative numbers numeric', () => {
    expect(cell(-60.5)).toBe('-60.5');
    expect(cell(100)).toBe('100');
    expect(cell(0)).toBe('0');
    expect(cell(0.000001)).toBe('0.000001');
  });

  it('quotes separators, quotes and line breaks', () => {
    expect(cell('a,"b"\nc')).toBe('"a,""b""\nc"');
  });
});

const page = (rows: string[], total: number) => ({
  data: rows,
  pagination: { page: 1, page_size: 2, total_items: 0, total_pages: total }
});

describe('fetchAllPages', () => {
  it('reads every page and drops a row that a newer one pushed to the next page', async () => {
    const pages = [page(['c', 'b'], 2), page(['b', 'a'], 2)];
    expect(await fetchAllPages(async (n) => pages[n - 1]!, key)).toEqual(['c', 'b', 'a']);
  });

  it('waits and repeats a rate-limited page, but fails on any other error', async () => {
    let calls = 0;
    const waits: number[] = [];
    const rows = await fetchAllPages(
      async () => {
        if (++calls === 1) throw new ApiError({ statusCode: 429, message: 'slow down' });
        return page(['a'], 1);
      },
      key,
      async (ms) => void waits.push(ms)
    );
    expect(rows).toEqual(['a']);
    expect(waits).toHaveLength(1);
    const broken = fetchAllPages(async (n) => {
      if (n === 2) throw new ApiError({ statusCode: 500, message: 'x' });
      return page(['a'], 2);
    }, key);
    await expect(broken).rejects.toThrow('x');
  });
});

describe('what an F1 may export', () => {
  const trade: TradeListItem = {
    ticket: '1',
    symbol: 'XAUUSD',
    lots: 1,
    type: 'TRADE',
    rebateUsd: 7,
    status: 'PROCESSED',
    closeTime: '',
    tradingAccountNumber: '51',
    traderName: 'Hoa',
    agentName: 'UPLINE'
  };

  it('has no agent column in trades, unlike the F0 file', () => {
    const file = (scope: TradeScope) =>
      toCsv(tradeExportColumns(key, scope, false, TradeTypeFilterEnum.TRADE), [trade]);
    expect(file(TradeScope.BRANCH)).not.toContain('UPLINE');
    expect(file(TradeScope.OWN)).not.toContain('UPLINE');
    expect(file(TradeScope.EXCHANGE)).toContain('UPLINE');
  });

  it('writes only known branch fields of a trader', () => {
    const trader = { name: 'Hoa', email: '—', account: '51', lots: 2, f0: 'UPLINE' };
    const csv = toCsv(branchExportColumns(key), [trader as unknown as BranchTrader]);
    expect(csv).not.toContain('UPLINE');
    expect(csv).not.toContain('—');
  });
});

describe('loadTradesForExport', () => {
  const origFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = origFetch;
    setSystemTime();
  });

  it('applies the table filters to all pages', async () => {
    setSystemTime(new Date('2026-12-26T10:00:00Z'));
    const urls: string[] = [];
    globalThis.fetch = mock(async (input: string) => {
      urls.push(String(input));
      const n = Number(new URL(String(input), 'http://x').searchParams.get('page'));
      const data = [
        { ticket: `t${n}`, tradingAccountNumber: n === 2 ? '52' : '51', type: 'TRADE' }
      ];
      const pagination = { page: n, page_size: 100, total_items: 3, total_pages: 3 };
      return Response.json({ success: true, data, pagination });
    }) as unknown as typeof fetch;
    const viewer = { tenantId: 't', tenantUserId: 'u' } as Parameters<
      typeof loadTradesForExport
    >[0];
    const member = { id: 'm', name: 'Hoa', tier: TradeMemberTierEnum.F2, accountNumber: '51' };
    const rows = await loadTradesForExport(
      viewer,
      { ...DEFAULT_FILTERS, traderId: 'm', type: TradeTypeFilterEnum.TRADE },
      [member],
      '2026-12-26T10:00:00.000Z'
    );
    expect(rows.map((row) => [row.ticket, row.traderName])).toEqual([
      ['t1', 'Hoa'],
      ['t3', 'Hoa']
    ]);
    expect(urls).toHaveLength(3);
    expect(urls[0]).toContain('type=TRADE');
    const periods = urls.map((url) => {
      const params = new URL(url, 'http://x').searchParams;
      return [params.get('from'), params.get('to')];
    });
    expect(periods).toEqual(
      Array(3).fill(['2026-12-19T17:00:00.000Z', '2026-12-26T10:00:00.000Z'])
    );
  });
});
