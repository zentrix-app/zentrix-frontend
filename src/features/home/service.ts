import { BaseService } from '@/lib/services/base.service';
import type {
  ActionItem,
  CommissionSummary,
  F1HomeOverview,
  F2HomeOverview,
  F2UnlinkedHomeOverview,
  HomeOverview,
  TopAgent,
  TopTrader
} from './types';
import type { ZAvatarTone } from '@/components/zentrix/primitives';
import { getServerAuthUser } from '@/lib/view-persona.server';
import { homeOverviewMock } from './mock';
import { homeOverviewF1Mock } from './mock-f1';
import { homeOverviewF2Mock, homeOverviewF2UnlinkedMock } from './mock-f2';

function mapCommission(comm: any): CommissionSummary | undefined {
  if (!comm) return undefined;
  return {
    total: Number(comm.total) || 0,
    currency: comm.currency || 'USD',
    changePct: Number(comm.changePct) || 0,
    today: Number(comm.today) || 0,
    avgPerDay: Number(comm.avgPerDay) || 0,
    chartMax: comm.chartMax ? Number(comm.chartMax) : undefined,
    points: Array.isArray(comm.points)
      ? comm.points.map((p: any) => ({
          date: p.date,
          weekday: p.weekday,
          value: Number(p.value) || 0,
          previousDate: p.previousDate,
          previousValue: Number(p.previousValue) || 0,
          isToday: Boolean(p.isToday)
        }))
      : []
  };
}

function mapActions(actions: any[]): ActionItem[] {
  if (!Array.isArray(actions)) return [];
  return actions.filter((a: any) => {
    return (
      a.kind === 'unlinked' ||
      a.kind === 'idleTraders' ||
      a.kind === 'invite' ||
      a.kind === 'clawback' ||
      a.kind === 'withdrawal'
    );
  }) as ActionItem[];
}

export class HomeService extends BaseService {
  constructor() {
    super('/api/wallet');
  }

  async getOverviewF0(): Promise<HomeOverview> {
    const user = await getServerAuthUser();
    const tenantId = user?.tenantId || '00000000-0000-0000-0000-000000005101';
    const tenantUserId = user?.tenantUserId || '10000000-0000-0000-0000-000000000001';

    try {
      const res = await this.get<any>(`/analytics/overview/${tenantId}/${tenantUserId}`);
      const m = res?.metrics || res;
      if (m && typeof m === 'object') {
        const comm = mapCommission(res?.commission) || {
          ...homeOverviewMock.commission,
          total: Number(m.actualProfit || 0)
        };

        const topAgents: TopAgent[] = Array.isArray(res?.topAgents)
          ? res.topAgents.map((a: any) => ({
              id: a.id,
              name: a.name,
              initials: a.initials,
              tone: (a.tone || 1) as ZAvatarTone,
              r1Rate: Number(a.r1Rate) || 70,
              lots: Number(a.lots) || 0,
              keepAmount: Number(a.keepAmount) || 0
            }))
          : [];

        const actions = Array.isArray(res?.actions) ? mapActions(res.actions) : [];

        return {
          ...homeOverviewMock,
          greeting: {
            ...homeOverviewMock.greeting,
            name: user?.name || homeOverviewMock.greeting.name
          },
          commission: comm,
          wallet: {
            ...homeOverviewMock.wallet,
            balance: Number(m.availableBalance ?? 0),
            withdrawnTotal: Number(m.totalWithdrawn ?? 0)
          },
          stats: {
            ...homeOverviewMock.stats,
            volumeLots: Number(m.totalVolume ?? 0),
            f1Count: typeof m.f1MembersCount === 'number' ? m.f1MembersCount : 0,
            f2Count: typeof m.f2MembersCount === 'number' ? m.f2MembersCount : 0
          },
          topAgents,
          actions
        };
      }
    } catch {
      // Non-fatal error
    }

    return {
      ...homeOverviewMock,
      greeting: {
        ...homeOverviewMock.greeting,
        name: user?.name || 'Master IB'
      },
      wallet: {
        ...homeOverviewMock.wallet,
        balance: 0,
        withdrawnTotal: 0
      },
      stats: {
        ...homeOverviewMock.stats,
        volumeLots: 0,
        f1Count: 0,
        f2Count: 0
      },
      topAgents: [],
      actions: []
    };
  }

  async getOverviewF1(): Promise<F1HomeOverview> {
    const user = await getServerAuthUser();
    const tenantId = user?.tenantId || '00000000-0000-0000-0000-000000005101';
    const tenantUserId = user?.tenantUserId || '10000000-0000-0000-0000-000000000002';

    try {
      const res = await this.get<any>(`/analytics/overview/${tenantId}/${tenantUserId}`);
      const m = res?.metrics || res;
      if (m && typeof m === 'object') {
        const comm = mapCommission(res?.commission) || {
          ...homeOverviewF1Mock.commission,
          total: Number(m.actualProfit || 0)
        };

        const topTraders: TopTrader[] = Array.isArray(res?.topTraders)
          ? res.topTraders.map((t: any) => ({
              id: t.id,
              name: t.name,
              initials: t.initials,
              tone: (t.tone || 1) as ZAvatarTone,
              lots: Number(t.lots) || 0,
              traderAmount: Number(t.traderAmount) || 0,
              keepAmount: Number(t.keepAmount) || 0,
              isNew: Boolean(t.isNew)
            }))
          : [];

        const actions = Array.isArray(res?.actions) ? mapActions(res.actions) : [];

        return {
          ...homeOverviewF1Mock,
          greeting: {
            ...homeOverviewF1Mock.greeting,
            name: user?.name || homeOverviewF1Mock.greeting.name
          },
          commission: comm,
          wallet: {
            ...homeOverviewF1Mock.wallet,
            balance: Number(m.availableBalance ?? 0),
            withdrawnTotal: Number(m.totalWithdrawn ?? 0)
          },
          stats: {
            ...homeOverviewF1Mock.stats,
            volumeLots: Number(m.totalVolume ?? 0),
            traders: typeof m.f2MembersCount === 'number' ? m.f2MembersCount : 0
          },
          topTraders,
          actions
        };
      }
    } catch {
      // Non-fatal error
    }

    return {
      ...homeOverviewF1Mock,
      greeting: {
        ...homeOverviewF1Mock.greeting,
        name: user?.name || 'Sub IB'
      },
      wallet: {
        ...homeOverviewF1Mock.wallet,
        balance: 0,
        withdrawnTotal: 0
      },
      stats: {
        ...homeOverviewF1Mock.stats,
        volumeLots: 0,
        traders: 0
      },
      topTraders: [],
      actions: []
    };
  }

  async getOverviewF2(): Promise<F2HomeOverview> {
    const user = await getServerAuthUser();
    const tenantId = user?.tenantId || '00000000-0000-0000-0000-000000005101';
    const tenantUserId = user?.tenantUserId || '10000000-0000-0000-0000-000000000003';

    try {
      const res = await this.get<any>(`/analytics/overview/${tenantId}/${tenantUserId}`);
      const m = res?.metrics || res;
      if (m && typeof m === 'object') {
        const comm = mapCommission(res?.commission) || homeOverviewF2Mock.rebate;
        const rebate = {
          ...comm,
          received: comm.total,
          clawedBack: 0
        };

        return {
          ...homeOverviewF2Mock,
          greeting: {
            ...homeOverviewF2Mock.greeting,
            name: user?.name || homeOverviewF2Mock.greeting.name
          },
          rebate,
          wallet: {
            ...homeOverviewF2Mock.wallet,
            balance: Number(m.availableBalance ?? 0),
            withdrawnTotal: Number(m.totalWithdrawn ?? 0)
          },
          stats: {
            ...homeOverviewF2Mock.stats,
            volumeLots: Number(m.totalVolume ?? 0)
          }
        };
      }
    } catch {
      // Non-fatal error
    }

    return {
      ...homeOverviewF2Mock,
      greeting: {
        ...homeOverviewF2Mock.greeting,
        name: user?.name || 'Trader'
      },
      wallet: {
        ...homeOverviewF2Mock.wallet,
        balance: 0,
        withdrawnTotal: 0
      },
      stats: {
        ...homeOverviewF2Mock.stats,
        volumeLots: 0
      },
      trades: []
    };
  }

  async getOverviewF2Unlinked(): Promise<F2UnlinkedHomeOverview> {
    const user = await getServerAuthUser();
    let balance = 0;
    let withdrawn = 0;

    if (user?.tenantId && user?.tenantUserId) {
      try {
        const res = await this.get<any>(`/balances/${user.tenantId}/${user.tenantUserId}`);
        if (res) {
          balance = Number(res.available_balance || 0);
          withdrawn = Number(res.total_withdrawn || 0);
        }
      } catch {
        // Non-fatal
      }
    }

    return {
      ...homeOverviewF2UnlinkedMock,
      greeting: {
        ...homeOverviewF2UnlinkedMock.greeting,
        name: user?.name || 'Trader'
      },
      available: balance,
      withdrawnTotal: withdrawn,
      volumeLots: 0
    };
  }
}

export const homeService = new HomeService();
