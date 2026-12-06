import { afterEach, describe, expect, it, mock } from 'bun:test';
import { navGroups } from '@/config/nav-config';
import { DEFAULT_AUTH_REDIRECT, getDefaultDashboardRoute, ROUTES } from '@/config/routes';
import { synthesizeCashflowChatReply } from '@/features/cashflow-agent/analyzer';
import {
  CashflowDataSource,
  CashflowHealthStatus,
  CashflowPeriod,
  ChurnSignalType,
  DealEfficiencyFlag,
  InsightCategory,
  InsightSeverity
} from '@/features/cashflow-agent/enums';
import { cashflowAgentService } from '@/features/cashflow-agent/service';
import { synthesizeCashflowBriefing } from '@/features/cashflow-agent/synthesizer';
import type { NetworkOverview } from '@/features/network/types';
import type { TradeListItem } from '@/features/trades/types';
import { WithdrawalDtoStatus } from '@/features/wallet-center/types';
import { PersonaTierEnum } from '@/lib/view-persona';

describe('Navigation order and role-based default route', () => {
  it('places AI Cashflow (overview route) at the bottom of the Main nav list', () => {
    const mainGroup = navGroups.find((g) => g.labelKey === 'navMain');
    expect(mainGroup).toBeDefined();
    const items = mainGroup?.items ?? [];
    expect(items[0]?.url).toBe(ROUTES.DASHBOARD.NETWORK);
    expect(items[items.length - 1]?.url).toBe(ROUTES.DASHBOARD.OVERVIEW);
    expect(items[items.length - 1]?.titleKey).toBe('nav.aiCashflow');
    expect(items[items.length - 1]?.icon).toBe('zAiAgent');
  });

  it('resolves F0/F1 default route to network and F2 to trades', () => {
    expect(DEFAULT_AUTH_REDIRECT).toBe(ROUTES.DASHBOARD.NETWORK);
    expect(getDefaultDashboardRoute(PersonaTierEnum.F0)).toBe(ROUTES.DASHBOARD.NETWORK);
    expect(getDefaultDashboardRoute(PersonaTierEnum.F1)).toBe(ROUTES.DASHBOARD.NETWORK);
    expect(getDefaultDashboardRoute(PersonaTierEnum.F2)).toBe(ROUTES.DASHBOARD.TRADES);
    expect(getDefaultDashboardRoute(undefined)).toBe(ROUTES.DASHBOARD.NETWORK);
  });
});

describe('synthesizeCashflowBriefing 4-pillar intelligence', () => {
  const sampleTrades: TradeListItem[] = [
    {
      ticket: '1001',
      symbol: 'XAUUSD',
      lots: 12,
      type: 'TRADE',
      rebateUsd: 600,
      status: 'PROCESSED',
      closeTime: '2026-12-05T10:00:00.000Z',
      tradingAccountNumber: '5001',
      agentId: 'f1-alpha',
      agentName: 'Alpha Desk',
      traderId: 'f2-1',
      traderName: 'Trader One'
    },
    {
      ticket: '1002',
      symbol: 'XAUUSD',
      lots: 4,
      type: 'CLAWBACK',
      rebateUsd: -150,
      status: 'CLAWBACK',
      closeTime: '2026-12-05T11:00:00.000Z',
      tradingAccountNumber: '5001',
      agentId: 'f1-alpha',
      agentName: 'Alpha Desk',
      traderId: 'f2-1',
      traderName: 'Trader One'
    },
    {
      ticket: '1003',
      symbol: 'EURUSD',
      lots: 8,
      type: 'TRADE',
      rebateUsd: 300,
      status: 'PROCESSED',
      closeTime: '2026-11-26T10:00:00.000Z',
      tradingAccountNumber: '5002',
      agentId: 'f1-beta',
      agentName: 'Beta Desk',
      traderId: 'f2-2',
      traderName: 'Trader Two'
    },
    {
      ticket: '1004',
      symbol: 'EURUSD',
      lots: 2,
      type: 'TRADE',
      rebateUsd: 60,
      status: 'PROCESSED',
      closeTime: '2026-12-04T10:00:00.000Z',
      tradingAccountNumber: '5002',
      agentId: 'f1-beta',
      agentName: 'Beta Desk',
      traderId: 'f2-2',
      traderName: 'Trader Two'
    }
  ];

  const networkOverview = {
    agents: [
      { id: 'f1-alpha', r1: 55, r2: 20 },
      { id: 'f1-beta', r1: 72, r2: 30 }
    ]
  } as unknown as NetworkOverview;

  it('computes clawback leakage, churn 7D decay, deal margin flags, and symbol mix', () => {
    const briefing = synthesizeCashflowBriefing({
      tier: PersonaTierEnum.F0,
      period: CashflowPeriod.THIRTY_DAYS,
      nowIso: '2026-12-06T10:00:00.000Z',
      tree: {
        viewer: { user_name: 'Master IB' },
        downlines: [
          {
            id: 'f1-alpha',
            role: 'F1',
            user_name: 'Alpha Desk',
            referral_code: 'ALPHA01',
            total_lots: '120',
            total_commission: '900'
          },
          {
            id: 'f1-beta',
            role: 'F1',
            user_name: 'Beta Desk',
            referral_code: 'BETA02',
            total_lots: '6',
            total_commission: '100'
          }
        ],
        unlinked: [{ id: 'u-1', role: 'F2', user_name: 'Orphan Trader' }]
      },
      networkOverview,
      overview: null,
      balance: {
        tenantId: 't1',
        userId: 'u1',
        currency: 'USD',
        availableBalance: 650,
        pendingBalance: 150,
        totalWithdrawn: 1200
      },
      withdrawals: [
        {
          id: 'wd-1',
          tenantId: 't1',
          userId: 'u1',
          payoutWalletId: 'pw-1',
          amount: 150,
          fee: 2,
          netAmount: 148,
          currency: 'USD',
          status: WithdrawalDtoStatus.PENDING,
          createdAt: '2026-12-06T09:00:00.000Z'
        }
      ],
      trades: sampleTrades
    });

    expect(briefing.source).toBe(CashflowDataSource.LIVE_SYNTHESIS);
    expect(briefing.clawback.totalLossUsd).toBe(150);
    expect(briefing.clawback.bySymbol[0]?.symbol).toBe('XAUUSD');
    expect(briefing.clawback.offenders[0]?.id).toBe('f1-alpha');

    expect(briefing.branches[1]?.efficiencyFlag).toBe(DealEfficiencyFlag.HIGH_RATE_LOW_VOL);
    expect(briefing.branches[1]?.spreadMarginPct).toBe(28);

    expect(briefing.churnSignals.some((s) => s.type === ChurnSignalType.UNLINKED)).toBe(true);
    expect(
      briefing.churnSignals.some(
        (s) => s.type === ChurnSignalType.COOLING && s.id === 'f1-beta' && s.atRiskUsd === 240
      )
    ).toBe(true);

    expect(briefing.symbolMix[0]?.symbol).toBe('XAUUSD');
    expect(briefing.summary.projected30dUsd).toBeGreaterThan(0);
    expect(briefing.playbook.some((p) => p.category === InsightCategory.CLAWBACK_EROSION)).toBe(
      true
    );
  });

  it('flags critical health when available balance is negative', () => {
    const briefing = synthesizeCashflowBriefing({
      tier: PersonaTierEnum.F2,
      period: CashflowPeriod.SEVEN_DAYS,
      nowIso: '2026-12-06T10:00:00.000Z',
      tree: null,
      overview: null,
      balance: {
        tenantId: 't1',
        userId: 'u2',
        currency: 'USD',
        availableBalance: -80,
        pendingBalance: 0,
        totalWithdrawn: 300
      },
      withdrawals: [],
      trades: []
    });

    expect(briefing.healthStatus).toBe(CashflowHealthStatus.WATCH);
    expect(
      briefing.playbook.some(
        (i) =>
          i.category === InsightCategory.NEGATIVE_BALANCE && i.severity === InsightSeverity.CRITICAL
      )
    ).toBe(true);
  });
});

describe('synthesizeCashflowChatReply', () => {
  const sampleBriefing = synthesizeCashflowBriefing({
    tier: PersonaTierEnum.F0,
    period: CashflowPeriod.THIRTY_DAYS,
    nowIso: '2026-12-06T10:00:00.000Z',
    tree: {
      downlines: [
        {
          id: 'f1-alpha',
          role: 'F1',
          user_name: 'Alpha Desk',
          referral_code: 'ALPHA01',
          total_lots: 50,
          total_commission: 400
        }
      ]
    },
    overview: null,
    balance: {
      tenantId: 't1',
      userId: 'u1',
      currency: 'USD',
      availableBalance: 400,
      pendingBalance: 100,
      totalWithdrawn: 200
    },
    withdrawals: [],
    trades: [
      {
        ticket: '2001',
        symbol: 'XAUUSD',
        lots: 5,
        type: 'CLAWBACK',
        rebateUsd: -90,
        status: 'CLAWBACK',
        closeTime: '2026-12-05T10:00:00.000Z',
        tradingAccountNumber: '5001'
      }
    ]
  });

  it('audits clawback breakdown by symbol when asked about clawbacks', () => {
    const reply = synthesizeCashflowChatReply({
      briefing: sampleBriefing,
      message: 'Kiểm tra các lệnh bị clawback',
      locale: 'vi',
      nowIso: '2026-12-06T10:05:00.000Z'
    });

    expect(reply.content).toContain('90.00 USD');
    expect(reply.table?.rows[0]?.cells[0]).toBe('XAUUSD');
  });

  it('returns top contributor ranking table for top-branch questions', () => {
    const reply = synthesizeCashflowChatReply({
      briefing: sampleBriefing,
      message: 'Nhánh nào đóng góp hoa hồng cao nhất?',
      locale: 'vi',
      nowIso: '2026-12-06T10:05:00.000Z'
    });

    expect(reply.content).toContain('Alpha Desk');
    expect(reply.table?.rows).toHaveLength(1);
    expect(reply.table?.rows[0]?.cells[0]).toBe('Alpha Desk');
  });

  it('answers liquidity queries with exact available and pending values', () => {
    const reply = synthesizeCashflowChatReply({
      briefing: sampleBriefing,
      message: 'Check available balance and pending payout',
      locale: 'en',
      nowIso: '2026-12-06T10:05:00.000Z'
    });

    expect(reply.content).toContain('400.00 USD');
    expect(reply.content).toContain('100.00 USD');
    expect(reply.highlights?.length).toBeGreaterThanOrEqual(2);
  });
});

describe('CashflowAgentService backend & fallback', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('uses AI backend payload when /api/ai/cashflow/briefing succeeds', async () => {
    globalThis.fetch = mock(async (url: string | URL | Request) => {
      expect(url.toString()).toContain('/api/ai/cashflow/briefing');
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            health_score: 91,
            health_status: 'healthy',
            headline: 'All branches growing smoothly.',
            summary: {
              total_commission: 1500,
              total_volume_lots: 250,
              available_balance: 900,
              pending_payout: 0,
              withdrawn_total: 600,
              net_cashflow: 900,
              active_branches_count: 2,
              currency: 'USD'
            },
            playbook: [],
            branches: [],
            suggested_prompts: []
          }
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }) as unknown as typeof fetch;

    const result = await cashflowAgentService.getBriefing({
      tenantId: 't1',
      tenantUserId: 'u1',
      tier: PersonaTierEnum.F0,
      period: CashflowPeriod.THIRTY_DAYS,
      locale: 'en'
    });

    expect(result.source).toBe(CashflowDataSource.AI_BACKEND);
    expect(result.healthScore).toBe(91);
    expect(result.customHeadline).toBe('All branches growing smoothly.');
  });

  it('falls back to live synthesis when AI backend returns 404', async () => {
    globalThis.fetch = mock(async (url: string | URL | Request) => {
      const target = url.toString();
      if (target.includes('/api/ai/cashflow/briefing')) {
        return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 });
      }
      if (target.includes('/api/wallet/balances/')) {
        return new Response(
          JSON.stringify({
            available_balance: '320',
            pending_balance: '80',
            total_withdrawn: '100',
            currency: 'USD'
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (target.includes('/api/wallet/trades/')) {
        return new Response(JSON.stringify([]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      return new Response(JSON.stringify({ downlines: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }) as unknown as typeof fetch;

    const result = await cashflowAgentService.getBriefing({
      tenantId: 't1',
      tenantUserId: 'u1',
      tier: PersonaTierEnum.F1,
      period: CashflowPeriod.THIRTY_DAYS,
      locale: 'vi'
    });

    expect(result.source).toBe(CashflowDataSource.LIVE_SYNTHESIS);
    expect(result.summary.availableBalance).toBe(320);
    expect(result.summary.pendingPayout).toBe(80);
  });
});
