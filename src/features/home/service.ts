import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import type {
  ActionItem,
  CommissionSplit,
  CommissionSummary,
  F1BranchSplit,
  F1HomeOverview,
  F2HomeOverview,
  F2UnlinkedHomeOverview,
  HomeOverview,
  TopAgent,
  TopTrader
} from './types';
import type { ZAvatarTone } from '@/components/zentrix/primitives';
import { ACTIVE_TENANT } from '@/config/tenant';
import {
  createEmptyHomeOverview,
  createEmptyF1Overview,
  createEmptyF2Overview,
  createEmptyF2UnlinkedOverview
} from './defaults';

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

  async getOverviewF0(
    tenantId: string = ACTIVE_TENANT.id,
    tenantUserId: string = '10000000-0000-0000-0000-000000000001',
    options?: RequestOptions
  ): Promise<HomeOverview> {
    const empty = createEmptyHomeOverview('Master IB');

    try {
      const res = await this.get<any>(`/analytics/overview/${tenantId}/${tenantUserId}`, options);
      const m = res?.metrics || res;
      if (m && typeof m === 'object') {
        const comm = mapCommission(res?.commission) || {
          ...empty.commission,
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

        const totalProfit = Number(m.actualProfit || comm.total || 0);
        const split: CommissionSplit =
          res?.split ||
          (totalProfit > 0
            ? {
                total: totalProfit,
                currency: comm.currency || 'USD',
                sampleTicket: res?.sampleTicket || '88812345',
                you: {
                  amount: Math.round(totalProfit * 0.3 * 100) / 100,
                  pct: 30
                },
                f1: {
                  count: typeof m.f1MembersCount === 'number' ? m.f1MembersCount : 0,
                  amount: Math.round(totalProfit * 0.4 * 100) / 100,
                  pct: 40
                },
                f2: {
                  count: typeof m.f2MembersCount === 'number' ? m.f2MembersCount : 0,
                  amount: Math.round(totalProfit * 0.3 * 100) / 100,
                  pct: 30
                }
              }
            : empty.split);

        return {
          ...empty,
          greeting: {
            ...empty.greeting,
            name: res?.userName || empty.greeting.name
          },
          commission: comm,
          wallet: {
            ...empty.wallet,
            balance: Number(m.availableBalance ?? 0),
            withdrawnTotal: Number(m.totalWithdrawn ?? 0)
          },
          stats: {
            ...empty.stats,
            volumeLots: Number(m.totalVolume ?? 0),
            volumeChangePct: Number(m.volumeChangePct ?? 0),
            paidChangePct: Number(m.paidChangePct ?? 0),
            f1Count: typeof m.f1MembersCount === 'number' ? m.f1MembersCount : 0,
            f2Count: typeof m.f2MembersCount === 'number' ? m.f2MembersCount : 0
          },
          split,
          topAgents,
          actions
        };
      }
    } catch {
      // Non-fatal error
    }

    return empty;
  }

  async getOverviewF1(
    tenantId: string = ACTIVE_TENANT.id,
    tenantUserId: string = '10000000-0000-0000-0000-000000000002',
    options?: RequestOptions
  ): Promise<F1HomeOverview> {
    const empty = createEmptyF1Overview('Sub IB');

    try {
      const res = await this.get<any>(`/analytics/overview/${tenantId}/${tenantUserId}`, options);
      const m = res?.metrics || res;
      if (m && typeof m === 'object') {
        const comm = mapCommission(res?.commission) || {
          ...empty.commission,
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

        const totalProfit = Number(m.actualProfit || comm.total || 0);
        const r2Rate = Number(res?.split?.r2Rate ?? 40);
        const tradersPct = r2Rate;
        const youPct = 100 - tradersPct;
        const branchTotal =
          totalProfit > 0 ? Math.round((totalProfit / (youPct / 100)) * 100) / 100 : 0;
        const split: F1BranchSplit =
          res?.split ||
          (totalProfit > 0
            ? {
                total: branchTotal || totalProfit,
                currency: comm.currency || 'USD',
                sampleTicket: res?.sampleTicket || '88812345',
                r2Rate,
                you: {
                  amount: totalProfit,
                  pct: youPct
                },
                traders: {
                  count: typeof m.f2MembersCount === 'number' ? m.f2MembersCount : 0,
                  amount: Math.round((branchTotal - totalProfit) * 100) / 100,
                  pct: tradersPct
                }
              }
            : empty.split);

        return {
          ...empty,
          greeting: {
            ...empty.greeting,
            name: res?.userName || empty.greeting.name
          },
          commission: comm,
          wallet: {
            ...empty.wallet,
            balance: Number(m.availableBalance ?? 0),
            withdrawnTotal: Number(m.totalWithdrawn ?? 0)
          },
          stats: {
            ...empty.stats,
            volumeLots: Number(m.totalVolume ?? 0),
            traders: typeof m.f2MembersCount === 'number' ? m.f2MembersCount : 0
          },
          split,
          topTraders,
          actions
        };
      }
    } catch {
      // Non-fatal error
    }

    return empty;
  }

  async getOverviewF2(
    tenantId: string = ACTIVE_TENANT.id,
    tenantUserId: string = '10000000-0000-0000-0000-000000000003',
    options?: RequestOptions
  ): Promise<F2HomeOverview> {
    const empty = createEmptyF2Overview('Trader');

    try {
      const res = await this.get<any>(`/analytics/overview/${tenantId}/${tenantUserId}`, options);
      const m = res?.metrics || res;
      if (m && typeof m === 'object') {
        const comm = mapCommission(res?.commission) || empty.rebate;
        const rebate = {
          ...comm,
          received: comm.total,
          clawedBack: 0
        };

        return {
          ...empty,
          greeting: {
            ...empty.greeting,
            name: res?.userName || empty.greeting.name
          },
          rebate,
          wallet: {
            ...empty.wallet,
            balance: Number(m.availableBalance ?? 0),
            withdrawnTotal: Number(m.totalWithdrawn ?? 0)
          },
          stats: {
            ...empty.stats,
            volumeLots: Number(m.totalVolume ?? 0)
          }
        };
      }
    } catch {
      // Non-fatal error
    }

    return empty;
  }

  async getOverviewF2Unlinked(
    tenantId: string = ACTIVE_TENANT.id,
    tenantUserId: string = '10000000-0000-0000-0000-000000000004',
    options?: RequestOptions
  ): Promise<F2UnlinkedHomeOverview> {
    const empty = createEmptyF2UnlinkedOverview('Trader');
    let balance = 0;
    let withdrawn = 0;

    try {
      const res = await this.get<any>(`/balances/${tenantId}/${tenantUserId}`, options);
      if (res) {
        balance = Number(res.available_balance || 0);
        withdrawn = Number(res.total_withdrawn || 0);
      }
    } catch {
      // Non-fatal
    }

    return {
      ...empty,
      available: balance,
      withdrawnTotal: withdrawn,
      volumeLots: 0
    };
  }
}

export const homeService = new HomeService();
