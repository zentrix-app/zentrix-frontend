import React from 'react';
import { describe, expect, it, mock } from 'bun:test';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createTranslator } from 'next-intl';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import {
  earningsSummarySchema,
  mapEarningsSummary,
  mapMyRates,
  myRatesSchema
} from '@/features/trades/earnings-schema';
import { tradeExportColumns } from '@/features/trades/export';
import {
  buildMemberDirectory,
  enrichTradesWithMembers,
  filterTrades,
  DEFAULT_FILTERS
} from '@/features/trades/ledger';
import { mapTradeDto, mapTradeListItem } from '@/features/trades/mappers';
import { tradeDtoSchema, tradeListItemDtoSchema } from '@/features/trades/schema';
import { TradeMemberTierEnum, TradeScope, TradeTypeFilterEnum } from '@/features/trades/types';
import { toCsv } from '@/lib/csv';
import { ViewPersona } from '@/lib/view-persona';
import common from '@/locales/vi/common.json';
import network from '@/locales/vi/network.json';
import trade from '@/locales/vi/trade.json';
import { renderAsync } from '../helpers/render-async';
import { withAuth } from '../helpers/with-auth';

const messages = { ...common, ...network, ...trade };
const translator = (namespace?: string) =>
  createTranslator({ locale: 'vi', messages, namespace: namespace as 'trade' });

mock.module('next-intl', () => ({ useTranslations: translator, createTranslator }));
mock.module('next-intl/server', () => ({
  getLocale: async () => 'vi',
  getFormatter: async () => ({ list: (values: string[]) => values.join(', ') }),
  getTranslations: async (namespace?: string) => translator(namespace)
}));

const { TradesListView, TradeDetailView } = await import('@/features/trades');

// P = 100, R1 = 70, R2 = 40
const SPLIT = {
  total: '100',
  r1: '70',
  branch: '70',
  r2: '40',
  agent: '42',
  trader: '28',
  master: '30'
};
const mine = (amount: string, over: Record<string, unknown> = {}) => ({
  amount,
  recalled: '0',
  net: amount,
  state: 'held',
  zeroReason: null,
  ...over
});
const row = (over: Record<string, unknown> = {}) =>
  mapTradeListItem(
    tradeListItemDtoSchema.parse({
      ticket: '9001',
      symbol: 'XAUUSD',
      lots: '1',
      type: 'TRADE',
      rebateUsd: '70',
      status: 'PROCESSED',
      closeTime: '2026-12-20T03:00:00Z',
      tradingAccountNumber: '5111',
      ...over
    })
  );
const F1_ROW = { viewerRole: 'F1', mine: mine('42'), split: SPLIT };

const text = (html: string) =>
  html
    .replace(/<style>[^<]*<\/style>/g, '')
    .replace(/<!--.*?-->/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');

const render = async (element: React.ReactElement) =>
  text(
    await renderAsync(
      withAuth(
        <QueryClientProvider client={new QueryClient()}>
          <NuqsTestingAdapter>{element}</NuqsTestingAdapter>
        </QueryClientProvider>
      )
    )
  );
const renderList = (item: ReturnType<typeof row>, scope: TradeScope) =>
  render(<TradesListView trades={[item]} scope={scope} />);

const recipient = (id: string, level: string, role: string, original: string, share: string) => ({
  id,
  name: `Name ${id}`,
  level,
  role,
  sharePercent: share,
  original,
  clawback: '0'
});
const detail = (over: Record<string, unknown>, persona: ViewPersona) =>
  render(
    <TradeDetailView
      trade={mapTradeDto(
        tradeDtoSchema.parse({
          ticket: '9001',
          symbol: 'XAUUSD',
          volume: '1',
          mt5Account: '5111',
          broker: 'Exness',
          currency: 'USD',
          status: 'settled',
          closedAt: '2026-12-20T03:00:00Z',
          statementAt: '2026-12-20T04:00:00Z',
          ...over
        }),
        persona
      )}
    />
  );

describe('trade list', () => {
  it('shows an F1 their 42, with the 70 of the branch as its base', async () => {
    const html = await renderList(row(F1_ROW), TradeScope.BRANCH);
    expect(html).toContain('Bạn nhận');
    expect(html).toContain('+42.00');
    expect(html).toContain('nhánh nhận 70.00');
    expect(html).toContain('Chờ đối soát');
    expect(html).not.toContain('+70.00');
  });

  it('keeps the amount and the label of a backend without own shares', async () => {
    const html = await renderList(row(), TradeScope.BRANCH);
    expect(html).toContain('Nhánh nhận');
    expect(html).toContain('+70.00');
    expect(html).not.toContain('Bạn nhận');
  });

  it('falls back when the own share is malformed instead of showing 0', () => {
    expect(row({ ...F1_ROW, mine: { ...mine('42'), net: 'n/a' } }).mine).toBeUndefined();
  });

  it('says why a trade paid nothing, and tells an F2 no rate', async () => {
    const none = (role: string, zeroReason: string) =>
      row({ viewerRole: role, mine: mine('0', { state: 'none', zeroReason }), split: SPLIT });
    expect(await renderList(none('F1', 'no_deal_r1'), TradeScope.BRANCH)).toContain(
      'Nhánh chưa có tỷ lệ'
    );
    expect(await renderList(none('F2', 'no_deal_r1'), TradeScope.OWN)).toContain(
      'Lệnh không được hoàn phí'
    );
  });

  it('never keeps a split for an F2, even when one is sent', () => {
    const item = row({ viewerRole: 'F2', mine: mine('28'), split: SPLIT, perLot: '28' });
    expect(item.split).toBeUndefined();
    expect(item.perLot).toBe(28);
  });
});

describe('trade file', () => {
  const recalled = row({
    ...F1_ROW,
    mine: mine('42', { recalled: '8.4', net: '33.6' })
  });
  const clawback = row({
    ...F1_ROW,
    ticket: 'CB-1',
    type: 'CLAWBACK',
    lots: '0',
    mine: mine('-8.4'),
    split: { ...SPLIT, total: '-20', branch: '-14', agent: '-8.4', trader: '-5.6', master: '-6' }
  });

  const read = (type: TradeTypeFilterEnum, item: typeof recalled) => {
    const [header, cells] = toCsv(
      tradeExportColumns((key) => key, TradeScope.BRANCH, true, type),
      [item]
    )
      .slice(1)
      .trim()
      .split('\r\n')
      .map((line) => line.split(','));
    return new Map(header!.map((name, index) => [name, cells![index]]));
  };

  it('adds up for a partly recalled trade', () => {
    const file = read(TradeTypeFilterEnum.TRADE, recalled);
    const amount = (name: string) => Number(file.get(`${name} (USD)`));
    expect(amount('own')).toBe(33.6);
    expect(amount('own') + amount('csvRecalled') + amount('csvTraderReceives')).toBeCloseTo(70);
    expect(amount('rebateBranch')).toBe(70);
    expect(amount('rebateGross')).toBe(100);
    expect([file.get('csvBranchRate'), file.get('csvTraderRate')]).toEqual(['70', '40']);
  });

  it('holds only the negative amounts in the file of recalls', () => {
    const file = read(TradeTypeFilterEnum.CLAWBACK, clawback);
    expect(file.get('own (USD)')).toBe('-8.4');
    expect(file.has('csvRecalled (USD)')).toBe(false);
  });
});

describe('a second trading account', () => {
  const tree = {
    downlines: [{ id: 'f2', role: 'F2', user_name: 'Bình', account_number: '5000' }]
  };

  it('keeps the name and the filter of its owner', () => {
    const directory = buildMemberDirectory(tree, 'me');
    const { trades, members } = enrichTradesWithMembers(
      [row({ tenant_user_id: 'f2' }), row({ ticket: '2', tenant_user_id: 'me' })],
      directory
    );
    expect(trades[0]?.traderName).toBe('Bình');
    expect(filterTrades(trades, { ...DEFAULT_FILTERS, traderId: 'f2' })).toHaveLength(1);
    expect(trades[1]?.traderTier).toBe(TradeMemberTierEnum.SELF);
    expect(members).toHaveLength(1);
  });
});

const times = (html: string, part: string): number => html.split(part).length - 1;

describe('trade detail', () => {
  const F1_DETAIL = {
    ...F1_ROW,
    scope: 'branch',
    branchAmount: '70',
    recipients: [
      recipient('b', 'F2', 'trader', '28', '40'),
      recipient('a', 'F1', 'self', '42', '60')
    ]
  };

  it('shows an F1 every figure once, with the base of every rate', async () => {
    const html = await detail(F1_DETAIL, ViewPersona.F1);
    for (const amount of ['100.00', '70.00', '28.00', '42.00']) {
      expect([amount, times(html, amount)]).toEqual([amount, 1]);
    }
    expect(html).toMatch(/Bạn nhận 42\.00/);
    expect(html).toMatch(/Nhánh nhận · 70% số sàn trả 70\.00/);
    expect(html).toMatch(/Name b · 40% phần của nhánh 28\.00/);
    expect(html).not.toContain('Đã ghi nhận');
  });

  it('takes a recall off the amount of an F1, so the rows still lead to it', async () => {
    const html = await detail(
      { ...F1_DETAIL, mine: mine('42', { recalled: '8.4', net: '33.6' }) },
      ViewPersona.F1
    );
    expect(html).toMatch(/Bạn nhận 33\.60/);
    expect(html).toMatch(/Sàn thu hồi · phần của bạn −8\.40/);
  });

  const F0_NOTHING = {
    scope: 'exchange',
    commission: '100',
    recipients: [
      recipient('a', 'F1', 'agent', '60', '60'),
      recipient('b', 'F2', 'trader', '40', '40')
    ]
  };

  it.each([
    ['with own shares', { viewerRole: 'F0', mine: mine('0', { state: 'none' }) }],
    ['from an older backend', {}]
  ])('shows an F0 who gave away 100%% a zero, never the 60 of the F1 (%s)', async (_, own) => {
    const html = await detail({ ...F0_NOTHING, ...own }, ViewPersona.F0);
    expect(html).toContain('Bạn nhận 0.00');
    expect(html).toMatch(/Name a F1 · 60% số sàn trả 60\.00/);
  });

  it('shows an F2 no percentage and no money of others', async () => {
    const html = await detail(
      {
        scope: 'own',
        volume: '2',
        status: 'partialClawback',
        rebate: '28',
        rebateClawback: '5.6',
        clawback: {
          ratePercent: '20',
          amount: '5.6',
          reference: 'CB-1',
          at: '2026-12-21T03:00:00Z'
        },
        viewerRole: 'F2',
        mine: mine('28', {
          recalled: '5.6',
          net: '22.4',
          state: 'released',
          releasedAt: '2026-12-22T03:00:00Z'
        }),
        split: SPLIT,
        perLot: '11.2'
      },
      ViewPersona.F2
    );
    expect(times(html, '22.40')).toBe(1);
    expect(html).toContain('Mỗi lot 11.20 USD');
    expect(html).toContain('Sàn thu hồi −5.60');
    expect(html).toContain('Đã vào ví 22/12 10:00');
    expect(html).not.toContain('%');
    expect(html).not.toMatch(/100\.00|70\.00|42\.00/);
  });
});

const deal = (rate: string) => ({ rate, of: 'total', since: '2026-11-10T00:00:00Z' });

describe('earnings card and rate notice', () => {
  const summary = (over: Record<string, unknown>) =>
    mapEarningsSummary(
      earningsSummarySchema.parse({
        role: 'F1',
        days: 30,
        mine: { earned: '112', recalled: '0', net: '112', held: '42', released: '70' },
        trades: 2,
        lots: '2',
        perLot: null,
        ...over
      })
    );
  const renderCard = (earnings: ReturnType<typeof summary>) =>
    render(<TradesListView trades={[row(F1_ROW)]} scope={TradeScope.BRANCH} earnings={earnings} />);

  const SUM = { total: '200', branch: '140', agent: '112', trader: '28', mine: '112' };

  it('leads with the own amount and splits the total in amounts, not in percentages', async () => {
    const html = await renderCard(summary({ sum: SUM }));
    expect(html).toMatch(/30 ngày qua 112\.00 USD/);
    expect(html).toMatch(
      /Nhánh nhận · sàn\s+trả\s+200\.00 140\.00 USD Bạn 112\.00 USD Trader 28\.00/
    );
    expect(html).not.toContain('%');
    expect(html).not.toContain('Sàn thu hồi');
  });

  it('hides a split whose parts do not add up to its total', async () => {
    const html = await renderCard(summary({ sum: { ...SUM, mine: '70' } }));
    expect(html).not.toContain('140.00');
  });

  it('drops the money of others for an F2', () => {
    const own = summary({ role: 'F2', perLot: '28', sum: SUM, groups: [{ kind: 'own', ...SUM }] });
    expect([own.sum, own.groups, own.perLot]).toEqual([null, [], 28]);
  });

  it.each([
    ['F1', null, deal('40'), false, 'F0 chưa đặt tỷ lệ cho nhánh của bạn'],
    ['F1', deal('70'), null, true, 'Bạn chưa đặt tỷ lệ cho trader'],
    ['F2', null, null, false, 'Lệnh của bạn hiện chưa được hoàn phí']
  ])('tells %s who gets nothing', async (role, received, given, earns, message) => {
    const rates = mapMyRates(myRatesSchema.parse({ role, received, given, earns }));
    expect(await render(<TradesListView trades={[row(F1_ROW)]} rates={rates} />)).toContain(
      message
    );
  });
});
