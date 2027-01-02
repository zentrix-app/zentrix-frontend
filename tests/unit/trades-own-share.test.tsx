import React from 'react';
import { describe, expect, it, mock } from 'bun:test';
import { createTranslator } from 'next-intl';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { earningsSummarySchema, mapEarningsSummary } from '@/features/trades/earnings-schema';
import { tradeExportColumns } from '@/features/trades/export';
import {
  buildMemberDirectory,
  enrichTradesWithMembers,
  filterTrades,
  DEFAULT_FILTERS
} from '@/features/trades/ledger';
import { mapTradeDto, mapTradeListItem } from '@/features/trades/mappers';
import { tradeDtoSchema, tradeListItemDtoSchema } from '@/features/trades/schema';
import {
  TradeMemberTierEnum,
  TradeScope,
  TradeTypeFilterEnum,
  type TradeListItem
} from '@/features/trades/types';
import { toCsv } from '@/lib/csv';
import { ViewPersona } from '@/lib/view-persona';
import common from '@/locales/vi/common.json';
import trade from '@/locales/vi/trade.json';
import { renderAsync } from '../helpers/render-async';
import { withAuth } from '../helpers/with-auth';

const messages = { ...common, ...trade };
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

const render = async (element: React.ReactElement, searchParams = '') =>
  text(
    await renderAsync(
      withAuth(<NuqsTestingAdapter searchParams={searchParams}>{element}</NuqsTestingAdapter>)
    )
  );
const renderList = (items: TradeListItem[], scope: TradeScope, type = TradeTypeFilterEnum.ALL) =>
  render(<TradesListView trades={items} scope={scope} />, `?type=${type}`);

const recipient = (id: string, level: string, role: string, original: string, share: string) => ({
  id,
  name: `Name ${id}`,
  shortName: id,
  initials: 'NN',
  avatarTone: 1,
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
  it.each([
    [TradeScope.BRANCH, '42', '70'],
    [TradeScope.EXCHANGE, '30', '100']
  ])('shows an agent of scope %s their own share', async (scope, own, base) => {
    const html = await renderList([row({ mine: mine(own), rebateUsd: base })], scope);
    expect(html).toContain('Bạn nhận');
    expect(html).toContain(`+${own}.00 USD`);
    expect(html).toContain(`1.00 lot · +${own}.00 USD`);
    expect(html).not.toContain(`${base}.00`);
  });

  it('keeps the amount and the label of a backend without own shares', async () => {
    const html = await renderList([row()], TradeScope.BRANCH);
    expect(html).toContain('Nhánh nhận');
    expect(html).toContain('+70.00');
    expect(html).not.toContain('Bạn nhận');
  });

  it('falls back when the own share is malformed instead of showing 0', () => {
    expect(row({ ...F1_ROW, mine: { ...mine('42'), net: 'n/a' } }).mine).toBeUndefined();
  });

  it('never keeps a split, even when one is sent to an F2', () => {
    const item = row({ viewerRole: 'F2', mine: mine('28'), split: SPLIT, perLot: '28' });
    expect(item).not.toHaveProperty('split');
  });
});

describe('a recalled trade', () => {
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

  const read = (type: TradeTypeFilterEnum, items: TradeListItem[]) => {
    const [header, ...lines] = toCsv(
      tradeExportColumns((key) => key, TradeScope.BRANCH, true, type),
      items
    )
      .slice(1)
      .trim()
      .split('\r\n')
      .map((line) => line.split(','));
    return lines.map((cells) => new Map(header!.map((name, index) => [name, cells[index]])));
  };

  it('counts the recall once, whether it is a row of its own or not', async () => {
    const all = await renderList([recalled, clawback], TradeScope.BRANCH);
    expect(all).toContain('+42.00 USD');
    expect(all).toContain('−8.40 USD');
    expect(all).toContain('2 lệnh · 1.00 lot · +33.60 USD');
    expect(all).toContain('Thu hồi một phần');

    const trades = await renderList(
      [recalled, clawback],
      TradeScope.BRANCH,
      TradeTypeFilterEnum.TRADE
    );
    expect(trades).toContain('1 lệnh · 1.00 lot · +33.60 USD');
    expect(trades).toContain('Thu hồi một phần');
    expect(trades).not.toMatch(/42\.00|8\.40/);

    const allFile = read(TradeTypeFilterEnum.ALL, [recalled, clawback]);
    expect(allFile.map((line) => line.get('own (USD)'))).toEqual(['42', '-8.4']);
    expect(allFile[0]!.has('csvRecalled (USD)')).toBe(false);

    const [tradeLine] = read(TradeTypeFilterEnum.TRADE, [recalled]);
    expect(tradeLine!.get('own (USD)')).toBe('33.6');
    expect(tradeLine!.get('csvRecalled (USD)')).toBe('8.4');
    expect(tradeLine!.get('rebateBranch (USD)')).toBe('70');
  });

  it('keeps the posted amount when its recall is on another page', async () => {
    const html = await renderList([recalled], TradeScope.BRANCH);
    expect(html).toContain('1 lệnh · 1.00 lot · +42.00 USD');
  });

  it('holds only the negative amounts in the file of recalls', () => {
    const [line] = read(TradeTypeFilterEnum.CLAWBACK, [clawback]);
    expect(line!.get('own (USD)')).toBe('-8.4');
    expect(line!.has('csvRecalled (USD)')).toBe(false);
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

  it('finds the row of an F1 wherever it is, and leads its money through the F0 without his part', async () => {
    const html = await detail(F1_DETAIL, ViewPersona.F1);
    expect(html).toMatch(/Nhánh nhận 70\.00/);
    expect(html).toMatch(/Phần của bạn, chờ đối soát 42\.00 USD Nhánh nhận/);
    expect(html).toMatch(
      /Hoa hồng để chia 100\.00 USD.*Tổng đại lý · F0 chia 70% cho nhánh.*Bạn · F1 giữ 42\.00.*b · F2 nhận 28\.00/
    );
    expect(html).toContain('70% · 70.00');
    expect(html).toContain('40% · 28.00');
    expect(html).not.toContain('30.00');
  });

  it.each([
    [ViewPersona.F0, { scope: 'exchange', commission: '100' }],
    [ViewPersona.F1, { scope: 'branch', branchAmount: '0' }],
    [ViewPersona.F2, { scope: 'own', rebate: '0' }]
  ])('never calls a waiting trade paid (%s)', async (persona, over) => {
    const html = await detail(
      { ...over, status: 'settled', mine: mine('0', { state: 'none', zeroReason: 'waiting' }) },
      persona
    );
    expect(html).toContain('Đang chờ chia');
    expect(html).toMatch(/Bạn (giữ|nhận) cuối cùng —/);
    expect(html).not.toMatch(/Đã chia đủ|Đã ghi nhận hoa hồng|Chờ đối soát/);
  });

  it('takes a recall off the final amount of an F1', async () => {
    const html = await detail(
      { ...F1_DETAIL, mine: mine('42', { recalled: '8.4', net: '33.6' }) },
      ViewPersona.F1
    );
    expect(html).toMatch(/Phần của bạn, chờ đối soát 33\.60/);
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
    expect(html).toContain('Bạn giữ cuối cùng 0.00');
    expect(html).toMatch(/Name a F1 60% 60\.00/);
    // The money still goes through the F0
    expect(html).toMatch(/Bạn · F0 giữ 0\.00.*a · F1 giữ 60\.00.*b · F2 nhận 40\.00/);
  });

  it('keeps the F1 on the way when they gave the whole branch part to the trader', async () => {
    const html = await detail(
      {
        scope: 'exchange',
        commission: '100',
        viewerRole: 'F0',
        mine: mine('30'),
        recipients: [
          recipient('m', 'F0', 'self', '30', '30'),
          recipient('b', 'F2', 'trader', '70', '70')
        ]
      },
      ViewPersona.F0
    );
    expect(html).toMatch(/Bạn · F0 giữ 30\.00.*Đại lý · F1 giữ 0\.00.*b · F2 nhận 70\.00/);
    expect(html).toContain('100% · 70.00');
  });

  it('ends at the F0 when nothing was passed down', async () => {
    const html = await detail(
      {
        scope: 'exchange',
        commission: '100',
        recipients: [recipient('m', 'F0', 'self', '100', '100')]
      },
      ViewPersona.F0
    );
    expect(html).toContain('Bạn · F0 nhận 100.00');
    expect(html).not.toMatch(/· F1|· F2|NaN/);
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
    expect(html).toContain('Bạn nhận cuối cùng 22.40');
    expect(html).toContain('Sàn thu hồi −5.60');
    expect(html).not.toContain('%');
    expect(html).not.toMatch(/100\.00|70\.00|42\.00/);
  });
});

const recallAt = (at: string) => ({
  ratePercent: '20',
  amount: '5.6',
  reference: 'CB-1',
  at
});

describe('where the money of a trade is', () => {
  const own = (share: Record<string, unknown>, over: Record<string, unknown> = {}) =>
    detail({ scope: 'own', rebate: '28', viewerRole: 'F2', mine: share, ...over }, ViewPersona.F2);

  it('never words held money as received', async () => {
    const html = await own(mine('28'));
    expect(html).toContain('Phần của bạn, chờ đối soát 28.00');
    expect(html).toContain('Chờ đối soát chuyển vào ví sau khi Exness thanh toán');
    expect(html).not.toMatch(/Đã chia đủ|Đã vào ví|Bạn nhận cuối cùng/);
  });

  it('shows released money with the time of its release', async () => {
    const html = await own(mine('28', { state: 'released', releasedAt: '2026-12-22T03:00:00Z' }));
    expect(html).toContain('Đã vào ví Ticket');
    expect(html).toContain('Đã vào ví 22/12 10:00 · phần của bạn vào số dư khả dụng');
    expect(html).toContain('Bạn nhận cuối cùng 28.00');
  });

  it('adds no release step to money from before settlements', async () => {
    const html = await own(mine('28', { state: 'released', releasedAt: null }));
    expect(html).not.toContain('vào số dư khả dụng');
  });

  it.each([
    ['held', null, 'Chờ đối soát'],
    ['released', '2026-12-22T03:00:00Z', 'Đã vào ví']
  ])('never calls a partly recalled %s trade recalled', async (state, releasedAt, label) => {
    const html = await own(mine('28', { recalled: '5.6', net: '22.4', state, releasedAt }), {
      status: 'partialClawback',
      clawback: recallAt('2026-12-21T03:00:00Z')
    });
    expect(html).toContain(`${label} Thu hồi một phần`);
    expect(html).not.toContain('Đã thu hồi');
    // The recall came first, so what happened to the rest is the last step
    expect(html.lastIndexOf(label)).toBeGreaterThan(html.indexOf('CB-1'));
  });

  it.each([
    ['before', '2026-12-21T03:00:00Z', false],
    ['after', '2026-12-23T03:00:00Z', true]
  ])('tells a full recall %s the release', async (_, at, wasReleased) => {
    const html = await own(
      mine('28', {
        recalled: '28',
        net: '0',
        state: 'recalled',
        releasedAt: '2026-12-22T03:00:00Z'
      }),
      { status: 'fullClawback', clawback: recallAt(at) }
    );
    expect(html).toContain('Đã thu hồi Ticket');
    expect(html.includes('Đã vào ví')).toBe(wasReleased);
  });

  const NOTHING = (zeroReason: string) => mine('0', { state: 'none', zeroReason });

  it('says why an F1 has no share, and tells an F2 nothing about rates', async () => {
    const f1 = await detail(
      { scope: 'branch', branchAmount: '0', mine: NOTHING('no_deal_r1') },
      ViewPersona.F1
    );
    expect(f1).toContain('Không có phần của bạn');
    expect(f1).toContain('nhánh chưa có mức chia R1');

    const f2 = await own(NOTHING('no_deal_r1'));
    expect(f2).toContain('Lệnh này không có hoa hồng cho bạn.');
    expect(f2).not.toMatch(/R1|R2/);
  });

  it('ignores a reason it does not know', async () => {
    expect(await own(NOTHING('new_reason'))).not.toContain('Bạn không có phần từ lệnh này');
  });

  const STATES = [
    ['held', 'Chờ đối soát'],
    ['released', 'Đã vào ví'],
    ['recalled', 'Đã thu hồi']
  ] as const;

  it.each(STATES)('shows the state %s in the list and the file', async (state, label) => {
    const item = row({ ...F1_ROW, mine: mine('42', { state }) });
    expect(await renderList([item], TradeScope.BRANCH)).toContain(label);
    const status = tradeExportColumns(
      translator('trade.list') as unknown as (key: string) => string,
      TradeScope.BRANCH,
      true,
      TradeTypeFilterEnum.ALL
    ).find((column) => column.header === 'Trạng thái');
    expect(status?.value(item)).toBe(label);
    // A recall row is taken out of a balance, never put into the wallet
    const recall = row({ ...F1_ROW, type: 'CLAWBACK', mine: mine('-8', { state }) });
    expect(status?.value(recall)).toBe('Đã thu hồi');
    const waiting = row({ status: 'PENDING', mine: NOTHING('waiting') });
    expect(status?.value(waiting)).toBe('Đang chờ chia');
  });
});

describe('earnings summary', () => {
  it('drops the money of others for an F2', () => {
    const sum = { total: '200', branch: '140', agent: '112', trader: '28', mine: '28' };
    const own = mapEarningsSummary(
      earningsSummarySchema.parse({
        role: 'F2',
        days: 30,
        mine: { recalled: '0', net: '28', held: '0', released: '28' },
        trades: 1,
        lots: '1',
        perLot: '28',
        sum,
        groups: [{ kind: 'own', ...sum }]
      })
    );
    expect([own.sum, own.groups, own.perLot]).toEqual([null, [], 28]);
  });
});
