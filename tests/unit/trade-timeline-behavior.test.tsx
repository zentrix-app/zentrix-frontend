import React from 'react';
import { describe, expect, it, mock } from 'bun:test';
import { ShareState, TradeStatus, type OwnShare, type TradeView } from '@/features/trades/types';
import { echoTranslator } from '../helpers/element-tree';
import { renderAsync } from '../helpers/render-async';
import {
  SCALPING_CLAWBACK,
  buildBranchTrade,
  buildExchangeTrade,
  buildOwnTrade
} from '../helpers/trade-fixtures';

mock.module('next-intl/server', () => ({
  getTranslations: async (namespace?: string) => echoTranslator(namespace)
}));

const { TradeTimeline } = await import('@/features/trades/components/trade-timeline');

const STEP = /trade\.(?:timeline\.(closed|statement|clawback)Title|share\.state\.(held|released))/g;
const RECALLED = { status: TradeStatus.PARTIAL_CLAWBACK, clawback: SCALPING_CLAWBACK } as const;
const share = (over: Partial<OwnShare>): OwnShare => ({
  amount: 80,
  recalled: 0,
  net: 80,
  state: ShareState.HELD,
  zeroReason: null,
  releasedAt: null,
  ...over
});

const render = (trade: TradeView) => renderAsync(<TradeTimeline trade={trade} />);
const steps = async (trade: TradeView): Promise<string[]> =>
  [...(await render(trade)).matchAll(STEP)].map((match) => match[1] ?? match[2]!);

describe('TradeTimeline', () => {
  it.each([
    ['exchange', buildExchangeTrade()],
    ['branch', buildBranchTrade()],
    ['own', buildOwnTrade()]
  ])('lists only what is known of a trade of scope %s', async (_, trade) => {
    expect(await steps(trade)).toEqual(['closed', 'statement']);
  });

  it('says when each step happened and repeats nothing else', async () => {
    const html = await render(buildExchangeTrade(RECALLED));
    for (const time of ['07/11 09:00', '07/11 10:00', '08/11 07:00']) expect(html).toContain(time);
    expect(html).not.toMatch(/XAUUSD|MT5-111|400\.00|%/);
  });

  it('puts a recall before or after the money reached the wallet, as it happened', async () => {
    const released = (releasedAt: string) =>
      buildOwnTrade({ ...RECALLED, mine: share({ state: ShareState.RELEASED, releasedAt }) });
    expect(await steps(released('2026-11-09T00:00:00Z'))).toEqual([
      'closed',
      'statement',
      'clawback',
      'released'
    ]);
    expect(await steps(released('2026-11-07T04:00:00Z'))).toEqual([
      'closed',
      'statement',
      'released',
      'clawback'
    ]);
  });

  it('ends with the waiting money while it is held', async () => {
    expect(await steps(buildOwnTrade({ mine: share({}) }))).toEqual([
      'closed',
      'statement',
      'held'
    ]);
  });
});
