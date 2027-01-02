import { describe, expect, it, mock } from 'bun:test';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createTranslator } from 'next-intl';
import { renderToStaticMarkup } from 'react-dom/server';
import { mapBriefingDto } from '@/features/cashflow-agent/mappers';
import { CashflowPeriod } from '@/features/cashflow-agent/enums';
import { CashflowBriefingDtoSchema } from '@/features/cashflow-agent/schema';
import type { TradeActivity } from '@/features/cashflow-agent/types';
import { AuthContext, UserStatus, UserTier } from '@/lib/auth';
import { SessionAccess } from '@/lib/auth/session-access';
import { QUERY_KEYS } from '@/lib/query-keys';
import { PersonaTier, ViewPersona } from '@/lib/view-persona';
import common from '@/locales/vi/common.json';
import cashflow from '@/locales/vi/cashflowAgent.json';

const useTranslations = (namespace: string) =>
  createTranslator({
    locale: 'vi',
    messages: { ...common, ...cashflow },
    namespace: namespace as 'cashflowAgent',
    onError: (error) => {
      throw error;
    }
  });
mock.module('next-intl', () => ({ useTranslations, createTranslator }));

const { CashflowAgentView } =
  await import('@/features/cashflow-agent/components/cashflow-agent-view');

const TENANT = 't';
const VIEWER = 'u';
const PERIOD = CashflowPeriod.THIRTY_DAYS;
const AUTH = {
  isLoading: false,
  isAuthenticated: true,
  access: SessionAccess.ACTIVE,
  logout: async () => {},
  refreshUser: async () => {}
};
const USER = {
  id: '1',
  email: 'a@t.dev',
  name: 'A',
  status: UserStatus.ACTIVE,
  tenantId: TENANT,
  tenantUserId: VIEWER
};

const QUIET = {
  health_score: 90,
  summary: {
    total_commission: '30',
    projected_30d_usd: '45',
    total_volume_lots: '2',
    net_cashflow: '777',
    available_balance: '777',
    pending_payout: '0',
    withdrawn_total: '0',
    active_branches_count: 1
  },
  branches: [
    {
      id: 'an',
      name: 'An',
      role: 'F1',
      volume_lots: '2',
      commission_usd: '70',
      viewer_commission_usd: '30',
      share_percent: '100',
      r1_rate: '70',
      r2_rate: '40',
      spread_margin_pct: '30',
      efficiency_flag: 'topPerformer',
      health: 'healthy'
    }
  ],
  churn_signals: [
    { id: 'pool', name: '3', type: 'unlinked', recent_7d_usd: 0, prior_7d_usd: 0, at_risk_usd: 0 }
  ],
  symbol_mix: [
    {
      symbol: 'XAUUSD',
      lots: 2,
      net_rebate_usd: 30,
      clawback_usd: 0,
      share_percent: 100,
      trades_count: 1
    }
  ]
};
const RECALL = {
  total_loss_usd: '6',
  gross_usd: '36',
  rate_percent: '16.7',
  affected_trades_count: 2,
  by_symbol: ['XAUUSD', 'EURUSD'].map((symbol) => ({
    symbol,
    clawback_usd: '3',
    gross_usd: '18',
    erosion_percent: '16.7',
    clawback_count: 1
  })),
  offenders: [{ id: 'an', name: 'An', clawback_usd: '6', clawback_count: 2 }]
};
const COOLING = {
  id: 'an',
  name: 'An',
  type: 'cooling',
  recent_7d_usd: '1',
  prior_7d_usd: '9',
  drop_percent: '88',
  at_risk_usd: '8'
};

const ACTIVITY: TradeActivity = { count: 22, latestAt: new Date() };

function render(persona: ViewPersona, tier: PersonaTier, extra: object = {}): string {
  const dto = CashflowBriefingDtoSchema.parse({ ...QUIET, ...extra });
  const client = new QueryClient();
  client.setQueryData(
    QUERY_KEYS.ai.briefing(tier, PERIOD, 'vi', TENANT, VIEWER),
    mapBriefingDto(dto, tier, PERIOD)
  );
  client.setQueryData(QUERY_KEYS.ai.tradeActivity(PERIOD, TENANT, VIEWER), ACTIVITY);
  return renderToStaticMarkup(
    <AuthContext.Provider value={{ ...AUTH, user: { ...USER, tier: UserTier[tier] } }}>
      <QueryClientProvider client={client}>
        <CashflowAgentView persona={persona} />
      </QueryClientProvider>
    </AuthContext.Provider>
  )
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');
}

describe('AI page', () => {
  it('shows an F0 what he keeps of a branch, not what the branch received', () => {
    const text = render(ViewPersona.F0, PersonaTier.F0);
    expect(text).toContain('Hoa hồng của bạn 30.00 USD');
    // R1, margin, lots, own commission
    expect(text).toContain('An F1 70% 30% 2.00 30.00 USD');
    expect(text).not.toContain('70.00 USD');
  });

  it('shows a dash when the backend does not tell the own part', () => {
    const [{ viewer_commission_usd: _own, ...branch }] = QUIET.branches;
    const text = render(ViewPersona.F0, PersonaTier.F0, { branches: [branch] });
    expect(text).toContain('70% 30% 2.00 —');
    // Without the split of the tree the simulator has nothing to apply a rate to
    expect(text).toContain('Chênh lệch giữ lại dự kiến —');
  });

  it('counts a missing rate as 0%, never as a usual one', () => {
    const text = render(ViewPersona.F1, PersonaTier.F1);
    expect(text).toContain('(Hiện tại: 0%)');
    expect(text).toContain('Bạn giữ lại 100%');
  });

  it('keeps the health score, the radar and the clawback monitor', () => {
    const text = render(ViewPersona.F0, PersonaTier.F0, {
      health_score: 68,
      health_status: 'watch',
      clawback: RECALL,
      churn_signals: [...QUIET.churn_signals, COOLING]
    });
    expect(text).toContain('Cần theo dõi · 68/100');
    expect(text).toContain('-6.00 USD');
    expect(text).toContain('-8.00 USD');
    expect(text).toContain('3 trader F2 chưa có đại lý');
  });

  it('shows a trader neither rates nor other people', () => {
    const text = render(ViewPersona.F2, PersonaTier.F2, { churn_signals: [COOLING] });
    expect(text).toContain('30.00 USD');
    expect(text).not.toMatch(/\bR[12]\b|Radar|nhánh|sàn trả|để chia|70%|\bAn\b/i);
  });

  it('tells a trader about held money only when there is some', () => {
    const held = { summary: { ...QUIET.summary, held_balance: '7' } };
    expect(render(ViewPersona.F2, PersonaTier.F2, held)).toContain('Chờ đối soát 7.00 USD');
    expect(render(ViewPersona.F2, PersonaTier.F2)).not.toContain('đối soát');
  });
});
