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
  summary: {
    total_commission: '30',
    projected_30d_usd: '45',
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
      efficiency_flag: 'topPerformer',
      health: 'healthy'
    }
  ],
  churn_signals: [
    { id: 'pool', name: '3', type: 'unlinked', recent_7d_usd: 0, prior_7d_usd: 0, at_risk_usd: 0 }
  ],
  symbol_mix: [{ symbol: 'XAUUSD', lots: 2, net_rebate_usd: 30, clawback_usd: 0, trades_count: 1 }]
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

const DAY_MS = 86_400_000;
const ACTIVITY: TradeActivity = { count: 22, latestAt: new Date() };

function render(
  persona: ViewPersona,
  tier: PersonaTier,
  extra: object = {},
  activity = ACTIVITY
): string {
  const dto = CashflowBriefingDtoSchema.parse({ ...QUIET, ...extra });
  const client = new QueryClient();
  client.setQueryData(
    QUERY_KEYS.ai.briefing(tier, PERIOD, 'vi', TENANT, VIEWER),
    mapBriefingDto(dto, tier, PERIOD)
  );
  client.setQueryData(QUERY_KEYS.ai.tradeActivity(PERIOD, TENANT, VIEWER), activity);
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

const JARGON =
  /\bR[12]\b|clawback|rò rỉ|thất thoát|tình báo|volume|\bdeal\b|tuyến dưới|AI Backend/i;

describe('AI page', () => {
  it('shows no radar, recalls, actions or pairs when there is nothing to say', () => {
    const text = render(ViewPersona.F0, PersonaTier.F0);
    expect(text).toContain('Bạn nhận trong 30 ngày qua');
    expect(text).toContain('Ước tính 30 ngày tới: 45.00 USD');
    for (const title of ['Radar sụt giảm', 'Sàn thu hồi', 'Việc nên làm', 'Bạn nhận theo cặp']) {
      expect(text).not.toContain(title);
    }
    // The wallet page owns the balance
    expect(text).not.toContain('777');
    expect(text).not.toMatch(JARGON);
  });

  it('shows who trades less and where money was taken back', () => {
    const text = render(ViewPersona.F0, PersonaTier.F0, {
      clawback: RECALL,
      churn_signals: [COOLING]
    });
    expect(text).toContain('Radar sụt giảm');
    expect(text).toContain('Theo cặp');
    // One person alone has the whole amount
    expect(text).not.toContain('Theo người');
    expect(text).not.toMatch(JARGON);
  });

  it('leaves a recall of one pair and one person to the action', () => {
    const text = render(ViewPersona.F1, PersonaTier.F1, {
      clawback: { ...RECALL, by_symbol: RECALL.by_symbol.slice(0, 1) }
    });
    expect(text).not.toContain('Sàn thu hồi từ đâu');
  });

  it('remarks on people only when that tells three or more apart', () => {
    const people = (...flags: string[]) => ({
      branches: flags.map((efficiency_flag, i) => ({
        ...QUIET.branches[0],
        id: `p${i}`,
        efficiency_flag
      }))
    });
    const remarks = (...flags: string[]) =>
      render(ViewPersona.F1, PersonaTier.F1, people(...flags)).includes('Nhận xét');
    expect(remarks('topPerformer', 'topPerformer', 'balanced')).toBe(true);
    expect(remarks('topPerformer', 'topPerformer', 'topPerformer')).toBe(false);
    expect(remarks('topPerformer', 'balanced')).toBe(false);
  });

  it('lets only an F0 compare the rates of his people', () => {
    const f0 = render(ViewPersona.F0, PersonaTier.F0);
    expect(f0).toContain('Nhánh nhận (% số sàn trả)');
    expect(f0).toContain('70% 2.00 30.00');
    const f1 = render(ViewPersona.F1, PersonaTier.F1);
    expect(f1).toContain('Bạn nhận từ họ');
    expect(f1).not.toContain('số sàn trả');
  });

  it('shows a trader neither rates nor other people', () => {
    const text = render(ViewPersona.F2, PersonaTier.F2, { churn_signals: [COOLING] });
    expect(text).toContain('Bạn nhận trong 30 ngày qua');
    expect(text).not.toMatch(/Thử mức chia|Radar|nhánh|số sàn trả/);
    expect(text).not.toMatch(JARGON);
  });

  it('tells a trader about a pause once, without the balance his wallet shows', () => {
    const active = render(ViewPersona.F2, PersonaTier.F2);
    expect(active).toContain('22 lệnh · lệnh gần nhất');
    expect(active).not.toContain('777');
    const idle = render(
      ViewPersona.F2,
      PersonaTier.F2,
      {},
      {
        count: 22,
        latestAt: new Date(Date.now() - 9 * DAY_MS)
      }
    );
    expect(idle).toContain('Chưa có lệnh mới từ');
    expect(idle).not.toContain('lệnh gần nhất');
  });

  it.each([
    [ViewPersona.F0, PersonaTier.F0],
    [ViewPersona.F2, PersonaTier.F2]
  ])('mentions held money to %s only when there is some', (persona, tier) => {
    const held = { summary: { ...QUIET.summary, held_balance: '7' } };
    expect(render(persona, tier, held)).toContain('7.00 USD đang chờ đối soát');
    expect(render(persona, tier)).not.toContain('đối soát');
  });
});
