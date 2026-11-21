import { describe, expect, it } from 'bun:test';
import { tradesService } from '@/features/trades/service';
import { brokerService } from '@/features/exchange-manager/service';
import { analyticsService } from '@/features/overview/service';

describe('TradesService & Phase 3 Integration', () => {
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
