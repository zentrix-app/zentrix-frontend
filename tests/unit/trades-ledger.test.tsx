import React from 'react';
import { afterEach, describe, expect, it, mock } from 'bun:test';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { renderToStaticMarkup } from 'react-dom/server';
import { echoTranslator } from '../helpers/element-tree';
import { renderAsync as renderPlain } from '../helpers/render-async';
import { withAuth } from '../helpers/with-auth';
import {
  DEFAULT_FILTERS,
  buildMemberDirectory,
  enrichTradesWithMembers,
  filterTrades,
  summarizeFilteredTrades
} from '@/features/trades/ledger';
import {
  buildTradesFilterSearchParams,
  parseTradesLedgerFilters
} from '@/features/trades/ledger-url';
import { mapTradeListItem } from '@/features/trades/mappers';
import {
  TradeMemberTierEnum,
  TradeScope,
  TradeTypeFilterEnum,
  type TradeListItem
} from '@/features/trades/types';
import { buildAgentTradesHref, buildTraderTradesHref } from '@/features/network/format';

function renderAsync(element: React.ReactElement, searchParams = ''): Promise<string> {
  return renderPlain(
    <NuqsTestingAdapter searchParams={searchParams}>{element}</NuqsTestingAdapter>
  );
}

function richTranslator(namespace?: string) {
  const t = echoTranslator(namespace);
  return Object.assign(t, {
    rich: (key: string, params?: Record<string, unknown>) =>
      t(
        key,
        Object.fromEntries(Object.entries(params ?? {}).filter(([, v]) => typeof v !== 'function'))
      )
  });
}

mock.module('next-intl', () => ({ useTranslations: richTranslator }));
mock.module('next-intl/server', () => ({
  getLocale: async () => 'en',
  getFormatter: async () => ({
    dateTime: (value: Date | number) => new Date(value).toISOString(),
    number: (value: number) => String(value),
    list: (values: string[]) => values.join(', ')
  }),
  getTranslations: async (namespace?: string) => richTranslator(namespace)
}));

const { TradesListView } = await import('@/features/trades');
const { BranchSelectedCard } = await import('@/features/network/components/branch-selected-card');
const { BranchTradersTable } = await import('@/features/network/components/branch-traders-table');
const { AgentDetailCard } = await import('@/features/network/components/agent-detail-card');
const { createRateDrafts } = await import('@/features/network/components/rate-drafts');
const { TraderPanel } = await import('@/features/network/components/trader-panel');
const { SelectionHintCard } = await import('@/features/network/components/selection-hint-card');

const hrefAttribute = (href: string) => `href="${href.replaceAll('&', '&amp;')}"`;

const SAMPLE_TREE = {
  downlines: [
    {
      id: 'f1-lan',
      role: 'F1',
      user_name: 'Lan Pham',
      user_email: 'lan@example.com'
    },
    {
      id: 'f2-hoa',
      role: 'F2',
      parent_tenant_user_id: 'f1-lan',
      user_name: 'Hoa Nguyen',
      account_number: '51234567'
    },
    {
      id: 'f2-minh',
      role: 'F2',
      parent_tenant_user_id: 'f1-lan',
      user_name: 'Minh Tran',
      account_number: '59999999'
    }
  ],
  unlinked: [
    {
      id: 'unl-nam',
      user_name: 'Nam Le',
      account_number: '58888888'
    }
  ]
};

const SAMPLE_TRADES: TradeListItem[] = [
  {
    ticket: '1001',
    symbol: 'XAUUSD',
    lots: 1.5,
    type: 'TRADE',
    rebateUsd: 15,
    status: 'PROCESSED',
    closeTime: '2026-10-20T12:00:00Z',
    tradingAccountNumber: '51234567'
  },
  {
    ticket: '1002',
    symbol: 'EURUSD',
    lots: 0.5,
    type: 'CLAWBACK',
    rebateUsd: -4.25,
    status: 'PROCESSED',
    closeTime: '2026-10-21T12:00:00Z',
    tradingAccountNumber: '59999999'
  },
  {
    ticket: '1003',
    symbol: 'BTCUSD',
    lots: 2.0,
    type: 'TRADE',
    rebateUsd: 30,
    status: 'PROCESSED',
    closeTime: '2026-10-22T12:00:00Z',
    tradingAccountNumber: '58888888'
  }
];

describe('trades ledger enrichment and filtering', () => {
  afterEach(() => mock.restore());

  it('builds a member directory and enriches trades by tradingAccountNumber', () => {
    const directory = buildMemberDirectory(SAMPLE_TREE);
    const { trades, members } = enrichTradesWithMembers(SAMPLE_TRADES, directory);

    expect(members.map((m) => m.id)).toEqual(['f1-lan', 'f2-hoa', 'f2-minh', 'unl-nam']);
    expect(trades[0]).toMatchObject({
      traderId: 'f2-hoa',
      traderName: 'Hoa Nguyen',
      traderTier: TradeMemberTierEnum.F2,
      agentId: 'f1-lan',
      agentName: 'Lan Pham'
    });
    expect(trades[2]).toMatchObject({
      traderId: 'unl-nam',
      traderName: 'Nam Le',
      traderTier: TradeMemberTierEnum.UNLINKED
    });
  });

  it('filters trades by traderId, agentId and type, and leaves the search to the server', () => {
    const directory = buildMemberDirectory(SAMPLE_TREE);
    const { trades } = enrichTradesWithMembers(SAMPLE_TRADES, directory);

    expect(
      filterTrades(trades, { ...DEFAULT_FILTERS, traderId: 'f2-hoa' }).map((t) => t.ticket)
    ).toEqual(['1001']);

    expect(
      filterTrades(trades, {
        ...DEFAULT_FILTERS,
        agentId: 'f1-lan',
        type: TradeTypeFilterEnum.CLAWBACK
      }).map((t) => t.ticket)
    ).toEqual(['1002']);

    expect(filterTrades(trades, { ...DEFAULT_FILTERS, query: 'Somebody who left' })).toHaveLength(
      3
    );
  });

  it('parses and serializes URL filter query parameters', () => {
    const parsed = parseTradesLedgerFilters({
      traderId: 'f2-hoa',
      type: 'clawback',
      q: 'XAU'
    });
    expect(parsed).toEqual({
      ...DEFAULT_FILTERS,
      traderId: 'f2-hoa',
      type: TradeTypeFilterEnum.CLAWBACK,
      query: 'XAU'
    });

    const params = buildTradesFilterSearchParams(parsed);
    expect(params.toString()).toBe('traderId=f2-hoa&type=CLAWBACK&q=XAU');
  });

  it('summarizes filtered trades totals accurately', () => {
    expect(summarizeFilteredTrades(SAMPLE_TRADES, TradeTypeFilterEnum.ALL, false)).toEqual({
      count: 3,
      // The clawback row adds no volume
      totalLots: 3.5,
      totalUsd: 40.75
    });
  });

  it.each([
    [undefined, TradeTypeFilterEnum.ALL],
    ['unknown', TradeTypeFilterEnum.ALL],
    ['ALL', TradeTypeFilterEnum.ALL],
    ['TRADE', TradeTypeFilterEnum.TRADE],
    ['CLAWBACK', TradeTypeFilterEnum.CLAWBACK]
  ])('opens a link with type %p in its tab', (type, expected) => {
    expect(parseTradesLedgerFilters({ type }).type).toBe(expected);
  });

  it('maps optional snake_case and camelCase trader metadata on trade list DTOs', () => {
    const mapped = mapTradeListItem({
      ticket: '999',
      symbol: 'XAUUSD',
      lots: '1',
      type: 'TRADE',
      rebateUsd: '10',
      status: 'PROCESSED',
      closeTime: '2026-10-22T12:00:00Z',
      tradingAccountNumber: '51234567',
      trader_id: 'f2-hoa',
      trader_name: 'Hoa Nguyen',
      trader_role: 'F2',
      agent_id: 'f1-lan',
      agent_name: 'Lan Pham'
    });

    expect(mapped).toMatchObject({
      traderId: 'f2-hoa',
      traderName: 'Hoa Nguyen',
      traderTier: TradeMemberTierEnum.F2,
      agentId: 'f1-lan',
      agentName: 'Lan Pham'
    });
  });
});

describe('TradesListView agency ledger UI', () => {
  it('renders trader attribution column and pre-filtered banner for agency scopes', async () => {
    const directory = buildMemberDirectory(SAMPLE_TREE);
    const { trades, members } = enrichTradesWithMembers(SAMPLE_TRADES, directory);

    const html = await renderAsync(
      withAuth(<TradesListView trades={trades} members={members} showTraderColumn />),
      '?traderId=f2-hoa'
    );

    expect(html).toContain('trade.list.trader');
    expect(html).toContain('Hoa Nguyen');
    expect(html).toContain('trade.list.filteringFor');
    expect(html).toContain('trade.list.backToNetwork');
    expect(html).toContain('trade.list.resetFilters');
    expect(html).toContain('#1001');
    expect(html).not.toContain('#1002');
    expect(html).not.toContain('#1003');
  });

  it('keeps the reset button slot mounted without layout shift when no filter is active', async () => {
    const directory = buildMemberDirectory(SAMPLE_TREE);
    const { trades, members } = enrichTradesWithMembers(SAMPLE_TRADES, directory);

    const html = await renderAsync(
      withAuth(<TradesListView trades={trades} members={members} showTraderColumn />)
    );

    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('pointer-events-none opacity-0');
    expect(html).toContain('trade.list.resetFilters');
  });

  it.each([
    [TradeScope.EXCHANGE, 'trade.list.rebateToShare'],
    [TradeScope.BRANCH, 'trade.list.rebateBranch'],
    [undefined, 'trade.list.rebate<']
  ])('names whose amount the rebate column holds for scope %s', async (scope, label) => {
    const html = await renderAsync(
      withAuth(<TradesListView trades={SAMPLE_TRADES} scope={scope} />)
    );
    expect(html).toContain(label);
  });

  it.each([
    ['PENDING', 'trade.list.rebatePending'],
    ['FAILED', 'trade.list.rebateFailed']
  ])('shows %s trades as not settled instead of a real zero', async (status, label) => {
    const zero = { ...SAMPLE_TRADES[0], rebateUsd: 0 };
    const html = await renderAsync(withAuth(<TradesListView trades={[{ ...zero, status }]} />));
    expect(html).toContain(label);
    const settled = await renderAsync(
      withAuth(<TradesListView trades={[{ ...zero, status: 'PROCESSED' }]} />)
    );
    expect(settled).not.toContain(label);
  });

  it('renders empty filtered state when no trades match', async () => {
    const directory = buildMemberDirectory(SAMPLE_TREE);
    const { members } = enrichTradesWithMembers(SAMPLE_TRADES, directory);

    const html = await renderAsync(
      withAuth(<TradesListView trades={[]} members={members} showTraderColumn />),
      '?q=NONEXISTENT'
    );

    expect(html).toContain('trade.list.emptyFiltered');
  });
});

describe('Network member trade filter links', () => {
  it('links F1 BranchSelectedCard and BranchTradersTable to filtered trades by traderId', () => {
    const trader = {
      id: 'f2-hoa',
      name: 'Hoa Nguyen',
      initials: 'HN',
      tone: 3 as const,
      lots: 4,
      branchReceived: 20,
      traderReceived: 8,
      youKeep: 12,
      hasTrades: true,
      isNew: false,
      signedIn: true,
      email: 'hoa@example.com',
      account: '51234567'
    };

    const selectedHtml = renderToStaticMarkup(
      <BranchSelectedCard trader={trader} onClose={() => {}} />
    );
    const tableHtml = renderToStaticMarkup(
      <NuqsTestingAdapter>
        <BranchTradersTable traders={[trader]} />
      </NuqsTestingAdapter>
    );

    expect(selectedHtml).toContain(hrefAttribute(buildTraderTradesHref('f2-hoa')));
    expect(tableHtml).toContain(hrefAttribute(buildTraderTradesHref('f2-hoa')));
  });

  it('links F0 AgentDetailCard, TraderPanel, and SelectionHintCard to filtered trades', () => {
    const agent = {
      id: 'f1-lan',
      name: 'Lan Pham',
      shortName: 'Pham',
      initials: 'LP',
      tone: 2 as const,
      signedIn: true,
      email: 'lan@example.com',
      account: '51230000',
      joinedAt: '2026-02-03',
      lots: 12,
      r1: 70,
      draftR1: 70,
      branchPaid: 100,
      branchReceived: 70,
      agentReceived: 70,
      youKeep: 30,
      r2: 40,
      traderCount: 1,
      traders: [
        {
          id: 'f2-hoa',
          name: 'Hoa Nguyen',
          initials: 'HN',
          tone: 3 as const,
          lots: 4,
          received: 12,
          isNew: false,
          signedIn: true,
          email: 'hoa@example.com',
          account: '51234567'
        }
      ],
      history: []
    };

    const unlinked = {
      id: 'unl-nam',
      name: 'Nam Le',
      initials: 'NL',
      tone: 4 as const,
      lots: 2,
      youKeep: 20,
      isNew: false,
      signedIn: true,
      email: 'nam@example.com',
      account: '58888888'
    };

    const agentHtml = renderToStaticMarkup(
      <AgentDetailCard
        agent={agent}
        presets={[60, 70, 80]}
        rateDrafts={createRateDrafts()}
        onSaveR1={async () => {}}
      />
    );
    const panelHtml = renderToStaticMarkup(<TraderPanel agent={agent} />);
    const hintHtml = renderToStaticMarkup(<SelectionHintCard trader={unlinked} />);

    expect(agentHtml).toContain(hrefAttribute(buildAgentTradesHref('f1-lan')));
    expect(panelHtml).toContain(hrefAttribute(buildTraderTradesHref('f2-hoa')));
    expect(hintHtml).toContain(hrefAttribute(buildTraderTradesHref('unl-nam')));
  });
});
