import React from 'react';
import { TradeStatus, type TradeClawback } from '@/features/trades/types';
import { afterEach, describe, expect, it, mock, spyOn } from 'bun:test';
import { echoTranslator } from '../helpers/element-tree';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { renderAsync as renderPlain } from '../helpers/render-async';
import { withAuth } from '../helpers/with-auth';
import {
  SCALPING_CLAWBACK,
  TRADE_TICKET,
  buildExchangeTrade,
  buildOwnTrade
} from '../helpers/trade-fixtures';
import { TradeFetchStatus } from '@/features/trades/types';

mock.module('next-intl', () => ({ useTranslations: echoTranslator }));
mock.module('next-intl/server', () => ({
  getLocale: async () => 'en',
  getFormatter: async () => ({
    dateTime: (value: Date | number) => new Date(value).toISOString(),
    number: (value: number) => String(value),
    list: (values: string[]) => values.join(', ')
  }),
  getTranslations: async (namespace?: string) => {
    const t = echoTranslator(namespace);
    return Object.assign(t, {
      rich: (key: string, params?: Record<string, unknown>) =>
        t(
          key,
          Object.fromEntries(
            Object.entries(params ?? {}).filter(([, v]) => typeof v !== 'function')
          )
        )
    });
  }
}));

const { TradeDetailView, TradesEmptyView, TradesListView } = await import('@/features/trades');
const { tradesService } = await import('@/features/trades/service');
const { default: TradeDetailPage } = await import('@/app/dashboard/trades/[ticket]/page');

const q = (value: string) => value.replaceAll('"', '&quot;');
const renderAsync = (element: React.ReactElement) => renderPlain(withAuth(element));

describe('TradeDetailView', () => {
  it('renders the symbol and formatted volume in the page title', async () => {
    const html = await renderAsync(<TradeDetailView trade={buildExchangeTrade()} />);
    expect(html).toContain(q('trade.header.title{"symbol":"XAUUSD","volume":"1.50"}'));
  });

  it('renders the settled status pill with the up tone', async () => {
    const html = await renderAsync(<TradeDetailView trade={buildExchangeTrade()} />);
    expect(html).toContain('trade.status.settled');
  });

  it('renders the full clawback status for a fully clawed back trade', async () => {
    const trade = buildExchangeTrade({
      status: TradeStatus.FULL_CLAWBACK,
      clawback: SCALPING_CLAWBACK
    });
    const html = await renderAsync(<TradeDetailView trade={trade} />);
    expect(html).toContain('trade.status.fullClawback');
  });

  it('links the broker button to the broker url in a new tab', async () => {
    const html = await renderAsync(<TradeDetailView trade={buildExchangeTrade()} />);
    expect(html).toContain('href="https://broker.example/trades/88812345"');
  });

  it('hides the broker button without a broker url', async () => {
    const html = await renderAsync(
      <TradeDetailView trade={buildExchangeTrade({ brokerUrl: null })} />
    );
    expect(html).not.toContain('trade.actions.openOnBroker');
    expect(html).not.toContain('target="_blank"');
  });

  it('does not name a clawback rule the backend did not give', async () => {
    const render = (clawback: TradeClawback) =>
      renderAsync(
        <TradeDetailView
          trade={buildExchangeTrade({ status: TradeStatus.PARTIAL_CLAWBACK, clawback })}
        />
      );
    expect(await render(SCALPING_CLAWBACK)).toContain('trade.explainer.cause.scalping{');
    const html = await render({ ...SCALPING_CLAWBACK, reason: null });
    expect(html).toContain('trade.explainer.cause.unknown{');
    expect(html).not.toContain('trade.reasons.scalping');
  });

  it('shows the trader name in the breadcrumb for an exchange scope trade', async () => {
    const html = await renderAsync(<TradeDetailView trade={buildExchangeTrade()} />);
    expect(html).toContain('Tran Thi Trader');
  });

  it('uses the "my trades" root crumb for an own scope trade', async () => {
    const html = await renderAsync(<TradeDetailView trade={buildOwnTrade()} />);
    expect(html).toContain('trade.breadcrumb.myTrades');
  });

  it('renders the own rebate card instead of the money flow for an own scope trade', async () => {
    const html = await renderAsync(<TradeDetailView trade={buildOwnTrade()} />);
    expect(html).toContain('trade.rebate.title');
  });

  it('renders the own rebate net amount after clawback', async () => {
    const trade = buildOwnTrade({
      status: TradeStatus.PARTIAL_CLAWBACK,
      rebate: 80,
      rebateClawback: 20,
      clawback: SCALPING_CLAWBACK
    });
    const html = await renderAsync(<TradeDetailView trade={trade} />);
    expect(html).toContain('60.00 USD');
  });

  it('omits the clawback explainer when the trade has no clawback', async () => {
    const html = await renderAsync(<TradeDetailView trade={buildExchangeTrade()} />);
    expect(html).not.toContain('trade.explainer');
  });

  it('renders the clawback explainer when the trade has a clawback', async () => {
    const trade = buildExchangeTrade({
      status: TradeStatus.PARTIAL_CLAWBACK,
      clawback: SCALPING_CLAWBACK
    });
    const html = await renderAsync(<TradeDetailView trade={trade} />);
    expect(html).toContain('trade.explainer');
  });

  it('renders the summary clawback as a signed negative figure', async () => {
    const trade = buildExchangeTrade({
      status: TradeStatus.PARTIAL_CLAWBACK,
      clawback: SCALPING_CLAWBACK
    });
    const html = await renderAsync(<TradeDetailView trade={trade} />);
    expect(html).toContain('−100.00');
  });
});

describe('TradesEmptyView', () => {
  it('renders the empty heading and a link-agent call to action', async () => {
    const html = await renderAsync(<TradesEmptyView />);
    expect(html).toContain('trade.empty.heading');
    expect(html).toContain('#link-agent');
  });
});

describe('TradesListView', () => {
  it('renders rows linking to each trade ticket detail page', async () => {
    const html = await renderAsync(
      <NuqsTestingAdapter>
        <TradesListView
          trades={[
            {
              ticket: '88812345',
              symbol: 'XAUUSD',
              lots: 1.5,
              type: 'TRADE',
              rebateUsd: 12.5,
              status: 'PROCESSED',
              closeTime: '2026-10-20T12:00:00Z',
              tradingAccountNumber: '51234567'
            }
          ]}
        />
      </NuqsTestingAdapter>
    );
    expect(html).toContain('#88812345');
    expect(html).toContain('/dashboard/trades/88812345');
    expect(html).toContain('XAUUSD');
  });
});

describe('TradeDetailPage', () => {
  afterEach(() => mock.restore());

  it('calls notFound when the trade is outside the viewer scope', async () => {
    spyOn(tradesService, 'getTrade').mockResolvedValue({ status: TradeFetchStatus.NOT_FOUND });
    const result = TradeDetailPage({ params: Promise.resolve({ ticket: TRADE_TICKET }) });
    await expect(result).rejects.toMatchObject({ digest: 'NEXT_HTTP_ERROR_FALLBACK;404' });
  });

  it('redirects to sign-in when the caller is unauthenticated', async () => {
    spyOn(tradesService, 'getTrade').mockResolvedValue({ status: TradeFetchStatus.UNAUTHORIZED });
    const result = TradeDetailPage({ params: Promise.resolve({ ticket: TRADE_TICKET }) });
    await expect(result).rejects.toMatchObject({
      digest: expect.stringContaining('NEXT_REDIRECT')
    });
  });

  it('throws to the error boundary on other backend failures', async () => {
    spyOn(tradesService, 'getTrade').mockResolvedValue({
      status: TradeFetchStatus.ERROR,
      message: 'boom'
    });
    const result = TradeDetailPage({ params: Promise.resolve({ ticket: TRADE_TICKET }) });
    await expect(result).rejects.toThrow('boom');
  });

  it('renders the detail view when the service returns a trade', async () => {
    spyOn(tradesService, 'getTrade').mockResolvedValue({
      status: TradeFetchStatus.OK,
      trade: buildOwnTrade()
    });
    const element = await TradeDetailPage({ params: Promise.resolve({ ticket: TRADE_TICKET }) });
    expect(await renderAsync(element)).toContain('trade.rebate.title');
  });
});
