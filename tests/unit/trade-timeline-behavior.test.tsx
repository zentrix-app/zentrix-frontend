import React from 'react';
import { describe, expect, it, mock } from 'bun:test';
import { echoTranslator } from '../helpers/element-tree';
import { renderAsync } from '../helpers/render-async';
import {
  SCALPING_CLAWBACK,
  buildBranchTrade,
  buildExchangeTrade,
  buildOwnTrade
} from '../helpers/trade-fixtures';

mock.module('next-intl/server', () => ({
  getLocale: async () => 'en',
  getFormatter: async () => ({
    dateTime: (value: Date | number) => new Date(value).toISOString(),
    number: (value: number) => String(value),
    list: (values: string[]) => values.join(', ')
  }),
  getTranslations: async (namespace?: string) => echoTranslator(namespace)
}));

const { TradeTimeline } = await import('@/features/trades/components/trade-timeline');

type Trade = Parameters<typeof TradeTimeline>[0]['trade'];
type Params = Record<string, string | number>;

const STEP_TITLE = /trade\.timeline\.(closed|statement|clawback|notified)Title(?:Own)?/g;
const CLAWBACK_ON_STATEMENT = { status: 'partialClawback', clawback: SCALPING_CLAWBACK } as const;

async function render(trade: Trade): Promise<string> {
  const html = await renderAsync(<TradeTimeline trade={trade} />);
  return html.replaceAll('&quot;', '"').replaceAll('&amp;', '&');
}

const stepOrder = (html: string): string[] =>
  [...html.matchAll(STEP_TITLE)].map((match) => match[1]!);

function paramsOf(html: string, key: string): Params {
  const match = new RegExp(`${key.replaceAll('.', '\\.')}(\\{[^}]*\\})`).exec(html);
  if (!match) throw new Error(`${key} not rendered`);
  return JSON.parse(match[1]!) as Params;
}

describe('TradeTimeline exchange scope', () => {
  it('lists closed, statement, notified in order', async () => {
    expect(stepOrder(await render(buildExchangeTrade()))).toEqual([
      'closed',
      'statement',
      'notified'
    ]);
  });

  it('shows commission and both split rates in the statement detail', async () => {
    const html = await render(buildExchangeTrade());
    expect(paramsOf(html, 'trade.timeline.statementDetail')).toEqual({
      time: '07/11 10:00',
      amount: '+400.00',
      currency: 'USD',
      r1: '70%',
      r2: '50%'
    });
  });

  it('formats the closed detail with symbol, lots and account', async () => {
    const html = await render(buildExchangeTrade());
    expect(paramsOf(html, 'trade.timeline.closedDetail')).toEqual({
      time: '07/11 09:00',
      symbol: 'XAUUSD',
      volume: '1.50',
      account: 'MT5-111'
    });
  });

  it('notifies every recipient, naming the viewer as you', async () => {
    const html = await render(buildExchangeTrade());
    expect(paramsOf(html, 'trade.timeline.notifiedTitle')).toEqual({ count: 2 });
    expect(paramsOf(html, 'trade.timeline.notifiedDetail')).toEqual({
      names: 'trade.you, Tran Thi Trader'
    });
  });

  it('inserts the clawback step between statement and notified', async () => {
    const html = await render(buildExchangeTrade(CLAWBACK_ON_STATEMENT));
    expect(stepOrder(html)).toEqual(['closed', 'statement', 'clawback', 'notified']);
  });

  it('formats the clawback rate, negative amount, reason and reference', async () => {
    const html = await render(buildExchangeTrade(CLAWBACK_ON_STATEMENT));
    expect(paramsOf(html, 'trade.timeline.clawbackTitle')).toEqual({ rate: 25 });
    expect(paramsOf(html, 'trade.timeline.clawbackDetail')).toEqual({
      time: '08/11 07:00',
      amount: '−100.00',
      currency: 'USD',
      reason: 'trade.reasons.scalping'
    });
    expect(html).toContain('CB-1');
  });
});

describe('TradeTimeline branch scope', () => {
  it('lists closed, statement, notified in order', async () => {
    expect(stepOrder(await render(buildBranchTrade()))).toEqual([
      'closed',
      'statement',
      'notified'
    ]);
  });

  it('shows the branch amount and trader rate without the exchange split', async () => {
    const html = await render(buildBranchTrade());
    expect(paramsOf(html, 'trade.timeline.statementDetailBranch')).toEqual({
      time: '07/11 10:00',
      amount: '+280.00',
      currency: 'USD',
      r2: '50%'
    });
  });

  it('does not use the exchange or own statement copy', async () => {
    const html = await render(buildBranchTrade());
    expect(html).not.toContain('trade.timeline.statementDetail{');
    expect(html).not.toContain('statementDetailOwn');
  });

  it('notifies the viewer and the trader', async () => {
    const html = await render(buildBranchTrade());
    expect(paramsOf(html, 'trade.timeline.notifiedDetail')).toEqual({
      names: 'trade.you, Tran Thi Trader'
    });
  });

  it('adds a branch-scoped clawback step', async () => {
    const html = await render(buildBranchTrade(CLAWBACK_ON_STATEMENT));
    expect(stepOrder(html)).toEqual(['closed', 'statement', 'clawback', 'notified']);
    expect(html).toContain('trade.timeline.clawbackDetailBranch');
  });
});

describe('TradeTimeline own scope', () => {
  it('lists closed, statement, notified in order', async () => {
    expect(stepOrder(await render(buildOwnTrade()))).toEqual(['closed', 'statement', 'notified']);
  });

  it('shows only the viewer rebate in the statement detail', async () => {
    const html = await render(buildOwnTrade());
    expect(paramsOf(html, 'trade.timeline.statementDetailOwn')).toEqual({
      time: '07/11 10:00',
      amount: '+80.00',
      currency: 'USD'
    });
  });

  it('notifies only the viewer', async () => {
    const html = await render(buildOwnTrade());
    expect(paramsOf(html, 'trade.timeline.notifiedDetail')).toEqual({ names: 'trade.you' });
  });

  it('adds an own-scoped clawback step', async () => {
    const html = await render(buildOwnTrade(CLAWBACK_ON_STATEMENT));
    expect(stepOrder(html)).toEqual(['closed', 'statement', 'clawback', 'notified']);
    expect(html).toContain('trade.timeline.clawbackDetailOwn');
  });
});

describe('TradeTimeline minimal trades', () => {
  it('shows a zero commission as 0.00 without a sign', async () => {
    const html = await render(buildExchangeTrade({ commission: 0 }));
    expect(paramsOf(html, 'trade.timeline.statementDetail').amount).toBe('0.00');
  });

  it('renders a single notified person for an exchange trade without a downline', async () => {
    const [self] = buildExchangeTrade().recipients;
    const html = await render(buildExchangeTrade({ recipients: [self!] }));
    expect(paramsOf(html, 'trade.timeline.notifiedTitle')).toEqual({ count: 1 });
  });

  it('keeps the three base steps with no recipients and no clawback', async () => {
    const html = await render(buildExchangeTrade({ recipients: [] }));
    expect(stepOrder(html)).toEqual(['closed', 'statement', 'notified']);
  });

  it('omits the clawback step when the clawback is null', async () => {
    expect(stepOrder(await render(buildBranchTrade({ clawback: null })))).not.toContain('clawback');
  });
});
