import { describe, expect, it, mock, beforeEach, afterEach } from 'bun:test';
import { tradesService } from '@/features/trades/service';
import { brokerService } from '@/features/exchange-manager/service';
import { analyticsService } from '@/features/overview/service';

describe('TradesService & Phase 3 Integration', () => {
  const origFetch = globalThis.fetch;

  beforeEach(() => {
    globalThis.fetch = mock(async (url: string | URL | Request) => {
      const urlStr = url.toString();
      if (urlStr.includes('/trades/')) {
        if (urlStr.includes('10000000-0000-0000-0000-000000000002')) {
          return new Response(
            JSON.stringify({
              ticket: '88812345',
              symbol: 'XAUUSD',
              scope: 'branch',
              branchAmount: 700,
              traderRate: 40,
              recipients: [
                {
                  id: '2',
                  name: 'Sub IB F1',
                  shortName: 'F1',
                  initials: 'F1',
                  level: 'F1',
                  role: 'F1',
                  sharePercent: 30,
                  original: 300,
                  clawback: 60
                },
                {
                  id: '3',
                  name: 'Trader F2',
                  shortName: 'F2',
                  initials: 'F2',
                  level: 'F2',
                  role: 'F2',
                  sharePercent: 40,
                  original: 400,
                  clawback: 80
                }
              ]
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        if (urlStr.includes('10000000-0000-0000-0000-000000000003')) {
          return new Response(
            JSON.stringify({
              ticket: '88812345',
              symbol: 'XAUUSD',
              scope: 'own',
              rebate: 280,
              rebateClawback: 56
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response(
          JSON.stringify({
            ticket: '88812345',
            symbol: 'XAUUSD',
            volume: 10,
            mt5Account: 'MT5-882190',
            broker: 'Exness',
            commission: 1000,
            splitRates: { r1: 70, r2: 40 },
            clawback: {
              amount: 200,
              ratePercent: 20,
              reason: 'scalping'
            },
            recipients: [
              {
                id: '1',
                name: 'Master IB F0',
                shortName: 'F0',
                initials: 'F0',
                level: 'F0',
                role: 'F0',
                sharePercent: 30,
                original: 300,
                clawback: 60
              },
              {
                id: '2',
                name: 'Sub IB F1',
                shortName: 'F1',
                initials: 'F1',
                level: 'F1',
                role: 'F1',
                sharePercent: 30,
                original: 300,
                clawback: 60
              },
              {
                id: '3',
                name: 'Trader F2',
                shortName: 'F2',
                initials: 'F2',
                level: 'F2',
                role: 'F2',
                sharePercent: 40,
                original: 400,
                clawback: 80
              }
            ]
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (urlStr.includes('/api/broker')) {
        return new Response(
          JSON.stringify([
            { id: '1', name: 'Exness', slug: 'exness', isActive: true },
            { id: '2', name: 'Binance', slug: 'binance', isActive: true }
          ]),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (urlStr.includes('/api/analytics/overview')) {
        return new Response(
          JSON.stringify({
            metrics: {
              totalVolume: 3030400,
              totalVolumeChangePercent: 12.5,
              actualProfit: 141316,
              actualProfitChangePercent: 8.3,
              accumulatedCommissionF0: 250000,
              f1MembersCount: 11,
              f2MembersCount: 39
            },
            profitByExchange: [{ name: 'Binance', profit: 55400, percentage: 39.2 }],
            volumeByExchange: [{ exchange: 'binance', volume: 1200000, percent: 40 }]
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({}), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }) as any;
  });

  afterEach(() => {
    globalThis.fetch = origFetch;
  });

  it('fetches F0 trade detail with full scope and recipients', async () => {
    const trade = await tradesService.getTrade('88812345', 'f0');
    expect(trade).not.toBeNull();
    if (trade && trade.scope === 'exchange') {
      expect(trade.ticket).toBe('88812345');
      expect(trade.symbol).toBe('XAUUSD');
      expect(trade.scope).toBe('exchange');
      expect(trade.recipients.length).toBe(3);
      expect(trade.commission).toBe(1000);
      expect(trade.splitRates.r1).toBe(70);
      expect(trade.splitRates.r2).toBe(40);
      expect(trade.clawback).not.toBeNull();
      if (trade.clawback) {
        expect(trade.clawback.amount).toBe(200);
        expect(trade.clawback.ratePercent).toBe(20);
      }
    }
  });

  it('fetches F1 trade detail with branch scope and upline hidden', async () => {
    const trade = await tradesService.getTrade('88812345', 'f1');
    expect(trade).not.toBeNull();
    if (trade && trade.scope === 'branch') {
      expect(trade.scope).toBe('branch');
      expect(trade.recipients.length).toBe(2);
      expect(trade.recipients.find((r) => r.level === 'F0')).toBeUndefined();
      expect(trade.branchAmount).toBe(700);
      expect(trade.traderRate).toBe(40);
    }
  });

  it('fetches F2 trade detail with own rebate and clawback', async () => {
    const trade = await tradesService.getTrade('88812345', 'f2');
    expect(trade).not.toBeNull();
    if (trade && trade.scope === 'own') {
      expect(trade.scope).toBe('own');
      expect(trade.rebate).toBe(280);
      expect(trade.rebateClawback).toBe(56);
    }
  });

  it('fetches brokers via BrokerService', async () => {
    const res = await brokerService.getBrokers();
    expect(res).toBeDefined();
    expect(res.brokers.length).toBeGreaterThan(0);
    const exness = res.brokers.find((b) => b.slug.toLowerCase() === 'exness');
    expect(exness).toBeDefined();
    expect(exness?.isActive).toBe(true);
  });

  it('fetches overview analytics via AnalyticsService', async () => {
    const res = await analyticsService.getOverviewAnalytics();
    expect(res).toBeDefined();
    expect(res.metrics).toBeDefined();
    expect(res.metrics.totalVolume).toBeGreaterThan(0);
    expect(res.profitByExchange).toBeDefined();
    expect(res.volumeByExchange).toBeDefined();
  });
});
