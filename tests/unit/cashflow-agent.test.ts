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
import type { OverviewDto } from '@/features/network/overview-schema';
import type { NetworkOverview } from '@/features/network/types';
import { ShareState, type TradeListItem } from '@/features/trades/types';
import { WithdrawalDtoStatus } from '@/features/wallet-center/types';
import { PersonaTier } from '@/lib/view-persona';
import { replyTranslator } from '../helpers/cashflow-reply';

const node = (id: string, user_name: string) => ({
  id,
  role: 'F2' as const,
  user_name,
  total_commission: '20',
  total_lots: '1'
});

describe('Navigation order and role-based default route', () => {
  it('places AI Cashflow (ai-cashflow route) at the bottom of the Main nav list', () => {
    const mainGroup = navGroups.find((g) => g.labelKey === 'navMain');
    expect(mainGroup).toBeDefined();
    const items = mainGroup?.items ?? [];
    expect(items[0]?.url).toBe(ROUTES.DASHBOARD.NETWORK);
    expect(items[items.length - 1]?.url).toBe(ROUTES.DASHBOARD.AI_CASHFLOW);
    expect(items[items.length - 1]?.titleKey).toBe('nav.aiCashflow');
    expect(items[items.length - 1]?.icon).toBe('zAiAgent');
  });

  it('resolves default route to trades for all tiers', () => {
    expect(DEFAULT_AUTH_REDIRECT).toBe(ROUTES.DASHBOARD.TRADES);
    expect(getDefaultDashboardRoute(PersonaTier.F0)).toBe(ROUTES.DASHBOARD.TRADES);
    expect(getDefaultDashboardRoute(PersonaTier.F1)).toBe(ROUTES.DASHBOARD.TRADES);
    expect(getDefaultDashboardRoute(PersonaTier.F2)).toBe(ROUTES.DASHBOARD.TRADES);
    expect(getDefaultDashboardRoute(undefined)).toBe(ROUTES.DASHBOARD.TRADES);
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
      tier: PersonaTier.F0,
      period: CashflowPeriod.THIRTY_DAYS,
      nowIso: '2026-12-06T10:00:00.000Z',
      tree: {
        viewer: { user_name: 'Master IB' },
        downlines: [
          {
            id: 'f1-alpha',
            role: 'F1',
            user_name: 'Alpha Desk',
            total_lots: '120',
            total_commission: '900'
          },
          {
            id: 'f1-beta',
            role: 'F1',
            user_name: 'Beta Desk',
            total_lots: '6',
            total_commission: '100'
          }
        ],
        unlinked: [{ id: 'u-1', role: 'F2', user_name: 'Orphan Trader' }]
      },
      networkOverview,
      overview: {
        commission: {
          total: 80,
          currency: 'USD',
          changePct: 0,
          today: 0,
          avgPerDay: 10,
          points: Array.from({ length: 8 }, () => ({}))
        },
        metrics: { totalVolume: 77 }
      } as unknown as OverviewDto,
      balance: {
        tenantId: 't1',
        userId: 'u1',
        currency: 'USD',
        availableBalance: 650,
        heldBalance: 0,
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
    // The viewer's own 8-day commission, never the branches' totals or the trades
    expect(briefing.summary).toMatchObject({
      totalCommission: 80,
      commissionDays: 8,
      dailyRunRateUsd: 10,
      projected30dUsd: 300,
      totalVolumeLots: 77
    });
    expect(briefing.playbook.some((p) => p.category === InsightCategory.CLAWBACK_EROSION)).toBe(
      true
    );
  });

  it('compares branch clawbacks with rebates of the same trades, not with commission', () => {
    // F1 view: rebateUsd is the branch part, total_commission only the trader's own part
    const trade = (over: Partial<TradeListItem>): TradeListItem => ({
      ...sampleTrades[0],
      agentId: undefined,
      agentName: undefined,
      rebateUsd: 100,
      ...over
    });
    const { branches, clawback } = synthesizeCashflowBriefing({
      tier: PersonaTier.F1,
      period: CashflowPeriod.THIRTY_DAYS,
      nowIso: '2026-12-06T10:00:00.000Z',
      tree: {
        viewer: { user_name: 'Alpha Desk' },
        downlines: [node('f2-1', 'Trader One'), node('f2-2', 'Trader Two')],
        unlinked: []
      },
      overview: null,
      balance: null,
      withdrawals: [],
      trades: [
        trade({ ticket: '1' }),
        trade({ ticket: '2', type: 'CLAWBACK', rebateUsd: -10 }),
        trade({ ticket: '3', traderId: 'f2-2', traderName: 'Trader Two' }),
        trade({ ticket: '4', traderId: 'f2-2', type: 'CLAWBACK', rebateUsd: -30 })
      ]
    });
    const health = new Map(branches.map((b) => [b.id, b.health]));
    expect(health.get('f2-1')).toBe(CashflowHealthStatus.HEALTHY);
    expect(health.get('f2-2')).toBe(CashflowHealthStatus.CRITICAL);
    expect(clawback).toMatchObject({ grossUsd: 200, totalLossUsd: 40, ratePercent: 20 });
  });

  it('uses the own share of a trade, not what the broker paid or recalled', () => {
    const own = (amount: number) => ({
      amount,
      recalled: 0,
      net: amount,
      state: ShareState.HELD
    });
    // P = 100 with 20 recalled; the F0 keeps 30%
    const { clawback, symbolMix } = synthesizeCashflowBriefing({
      tier: PersonaTier.F0,
      period: CashflowPeriod.THIRTY_DAYS,
      nowIso: '2026-12-06T10:00:00.000Z',
      tree: null,
      overview: null,
      balance: null,
      withdrawals: [],
      trades: [
        { ...sampleTrades[0], rebateUsd: 100, mine: own(30) },
        { ...sampleTrades[1], rebateUsd: -20, mine: own(-6) }
      ]
    });
    expect(clawback).toMatchObject({ grossUsd: 30, totalLossUsd: 6, ratePercent: 20 });
    expect(symbolMix[0]).toMatchObject({ netRebateUsd: 24, clawbackUsd: 6 });
  });

  it('blames no single trader of an F1 for the rate that all of them share', () => {
    const { playbook } = synthesizeCashflowBriefing({
      tier: PersonaTier.F1,
      period: CashflowPeriod.THIRTY_DAYS,
      nowIso: '2026-12-06T10:00:00.000Z',
      tree: { downlines: [node('f2-1', 'Trader One')] },
      viewerR2Rate: 70,
      overview: null,
      balance: null,
      withdrawals: []
    });
    expect(playbook.map((item) => item.id)).not.toContain('deal-efficiency');
  });

  it('flags critical health when available balance is negative', () => {
    const briefing = synthesizeCashflowBriefing({
      tier: PersonaTier.F2,
      period: CashflowPeriod.SEVEN_DAYS,
      nowIso: '2026-12-06T10:00:00.000Z',
      tree: null,
      overview: null,
      balance: {
        tenantId: 't1',
        userId: 'u2',
        currency: 'USD',
        availableBalance: -80,
        heldBalance: 0,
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
    tier: PersonaTier.F0,
    period: CashflowPeriod.THIRTY_DAYS,
    nowIso: '2026-12-06T10:00:00.000Z',
    tree: {
      downlines: [
        {
          id: 'f1-alpha',
          role: 'F1',
          user_name: 'Alpha Desk',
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
      heldBalance: 0,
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

  // The i18n check does not read the reply builders, so every intent is worded here
  it.each(['vi', 'en'] as const)('has a %s text for every kind of question', (locale) => {
    const empty = synthesizeCashflowBriefing({
      tier: PersonaTier.F2,
      period: CashflowPeriod.THIRTY_DAYS,
      nowIso: '2026-12-06T10:00:00.000Z',
      tree: null,
      overview: null,
      balance: null,
      withdrawals: []
    });
    const questions = ['clawback', 'top', 'risk', 'withdraw', 'commission', 'hello', 'Alpha Desk'];
    for (const briefing of [sampleBriefing, empty]) {
      const contents = questions.map(
        (message) =>
          synthesizeCashflowChatReply({ briefing, message, t: replyTranslator(locale), nowIso: '' })
            .content
      );
      expect(contents.join(' ')).not.toMatch(/[{}]|undefined|NaN|cashflowAgent\./);
    }
  });

  it('audits clawback breakdown by symbol when asked about clawbacks', () => {
    const reply = synthesizeCashflowChatReply({
      briefing: sampleBriefing,
      message: 'Kiểm tra các lệnh bị clawback',
      t: replyTranslator('vi'),
      nowIso: '2026-12-06T10:05:00.000Z'
    });

    expect(reply.content).toContain('90.00 USD');
    expect(reply.table?.rows[0]?.cells[0]).toBe('XAUUSD');
  });

  it('returns top contributor ranking table for top-branch questions', () => {
    const reply = synthesizeCashflowChatReply({
      briefing: sampleBriefing,
      message: 'Nhánh nào đóng góp hoa hồng cao nhất?',
      t: replyTranslator('vi'),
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
      t: replyTranslator('en'),
      nowIso: '2026-12-06T10:05:00.000Z'
    });

    expect(reply.content).toContain('400.00 USD');
    expect(reply.content).toContain('100.00 USD');
    expect(reply.highlights?.length).toBeGreaterThanOrEqual(2);
  });
});

describe('held commission in the fallback chat', () => {
  const replyWithHeld = (heldBalance: number, message: string, locale: 'en' | 'vi') =>
    synthesizeCashflowChatReply({
      briefing: synthesizeCashflowBriefing({
        tier: PersonaTier.F2,
        period: CashflowPeriod.THIRTY_DAYS,
        nowIso: '2026-12-06T10:00:00.000Z',
        tree: null,
        overview: null,
        balance: {
          tenantId: 't1',
          userId: 'u2',
          currency: 'USD',
          availableBalance: 20,
          heldBalance,
          pendingBalance: 0,
          totalWithdrawn: 0
        },
        withdrawals: []
      }),
      message,
      t: replyTranslator(locale),
      nowIso: '2026-12-06T10:05:00.000Z'
    });

  it.each(['How much can I withdraw?', 'What is my commission?', 'Give me an overview'])(
    'says the held part cannot be withdrawn yet: %s',
    (message) => {
      expect(replyWithHeld(75, message, 'en').content).toContain(
        '75.00 USD is awaiting settlement and cannot be withdrawn'
      );
    }
  );

  it('says nothing about held money when there is none', () => {
    expect(replyWithHeld(0, 'Tôi rút được bao nhiêu?', 'vi').content).not.toContain('đối soát');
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
              held_balance: '45.5',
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
      tier: PersonaTier.F0,
      period: CashflowPeriod.THIRTY_DAYS,
      locale: 'en'
    });

    expect(result.source).toBe(CashflowDataSource.AI_BACKEND);
    expect(result.healthScore).toBe(91);
    expect(result.summary.heldBalance).toBe(45.5);
  });

  const briefingWith = (failing: string | null, commission: unknown) => {
    globalThis.fetch = mock(async (url: string | URL | Request) => {
      const target = url.toString();
      if (target.includes('/api/ai/cashflow/briefing')) {
        return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 });
      }
      if (failing && target.includes(failing)) {
        return new Response(JSON.stringify({ message: 'down' }), { status: 500 });
      }
      if (target.includes('/agreements/r2/')) {
        return new Response(JSON.stringify({ message: 'no deal' }), { status: 404 });
      }
      if (target.includes('/analytics/overview/')) {
        return new Response(JSON.stringify({ commission, metrics: { totalVolume: '5' } }), {
          status: 200
        });
      }
      if (target.includes('/withdrawals')) {
        return new Response(JSON.stringify([]), { status: 200 });
      }
      if (target.includes('/api/wallet/balances/')) {
        return new Response(
          JSON.stringify({
            available_balance: '320',
            held_balance: '150',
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

    return cashflowAgentService.getBriefing({
      tenantId: 't1',
      tenantUserId: 'u1',
      tier: PersonaTier.F1,
      period: CashflowPeriod.THIRTY_DAYS,
      locale: 'vi'
    });
  };

  it('falls back to live synthesis when AI backend returns 404', async () => {
    const result = await briefingWith(null, { total: '0', avgPerDay: '0', points: [] });

    expect(result.source).toBe(CashflowDataSource.LIVE_SYNTHESIS);
    expect(result.summary.availableBalance).toBe(320);
    expect(result.summary.pendingPayout).toBe(80);
    // Held commission stays out of the money the member already has
    expect(result.summary.heldBalance).toBe(150);
    expect(result.summary.netCashflow).toBe(400);
    // A real zero stays zero
    expect(result.summary.totalCommission).toBe(0);
    expect(result.summary.totalVolumeLots).toBe(5);
  });

  it.each(['/analytics/overview/', '/balances/', '/withdrawals', '/trades/', '/tree/', '/r2/'])(
    'fails instead of showing zeros when %s is down',
    async (path) => {
      await expect(briefingWith(path, { total: 1, points: [] })).rejects.toThrow();
    }
  );

  it('fails when the overview carries no commission', async () => {
    await expect(briefingWith(null, null)).rejects.toThrow('Empty');
  });
});
