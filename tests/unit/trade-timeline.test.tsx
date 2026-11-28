import React from 'react';
import { describe, expect, it, mock } from 'bun:test';
import { echoTranslator } from '../helpers/element-tree';
import { renderAsync } from '../helpers/render-async';
import { SCALPING_CLAWBACK, buildExchangeTrade, buildOwnTrade } from '../helpers/trade-fixtures';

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

const render = (trade: Parameters<typeof TradeTimeline>[0]['trade']) =>
  renderAsync(<TradeTimeline trade={trade} />);

describe('TradeTimeline', () => {
  it('renders closed, statement and notified steps for an exchange trade', async () => {
    const html = await render(buildExchangeTrade());
    expect(html).toContain('trade.timeline.closedTitle');
    expect(html).toContain('trade.timeline.statementDetail{');
    expect(html).toContain('trade.timeline.notifiedTitle{');
    expect(html).not.toContain('clawbackTitle');
  });

  it('shows a dash instead of an invented rate when the statement has no deal', async () => {
    const html = await render(buildExchangeTrade({ splitRates: { r1: null, r2: null } }));
    expect(html).toContain('&quot;r1&quot;:&quot;—&quot;');
    expect(html).not.toContain('70%');
  });

  it('uses the own-scope statement and notified copy', async () => {
    const html = await render(buildOwnTrade());
    expect(html).toContain('trade.timeline.statementDetailOwn');
    expect(html).toContain('trade.timeline.notifiedTitleOwn');
  });

  it('adds the clawback step with its reference', async () => {
    const html = await render(
      buildExchangeTrade({ status: 'partialClawback', clawback: SCALPING_CLAWBACK })
    );
    expect(html).toContain('trade.timeline.clawbackTitle');
    expect(html).toContain('trade.timeline.clawbackDetail');
  });

  it('matches the markup snapshots', async () => {
    expect(await render(buildExchangeTrade())).toMatchSnapshot();
    expect(await render(buildOwnTrade())).toMatchSnapshot();
    expect(
      await render(buildExchangeTrade({ status: 'partialClawback', clawback: SCALPING_CLAWBACK }))
    ).toMatchSnapshot();
  });
});
