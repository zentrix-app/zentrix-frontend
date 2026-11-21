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
  return actions.map((a: any) => {
    if (a.kind === 'unlinked') {
      return {
        id: a.id,
        kind: 'unlinked',
        count: Number(a.count) || 0,
        keepPct: Number(a.keepPct) || 100
      };
    }
    if (a.kind === 'invite') {
      return {
        id: a.id,
        kind: 'invite',
        code: a.code || '',
        linkedThisMonth: Number(a.linkedThisMonth) || 0
      };
    }
    if (a.kind === 'clawback') {
      return {
        id: a.id,
        kind: 'clawback',
        amount: Number(a.amount) || 0,
        currency: a.currency || 'USD',
        ticket: a.ticket || '',
        reason: (a.reason || 'scalping') as 'scalping'
      };
    }
    return {
      id: a.id,
      kind: 'withdrawal',
      amount: Number(a.amount) || 0,
      asset: a.asset || 'USDT',
      confirmations: Number(a.confirmations) || 0,
      requiredConfirmations: Number(a.requiredConfirmations) || 15
    };
  });
}

export class HomeService extends BaseService {
  constructor() {
    super('/api/wallet');
  }

  async getOverviewF0(): Promise<HomeOverview> {
    try {
      const res = await this.get<any>(
        '/analytics/overview/00000000-0000-0000-0000-000000005101/10000000-0000-0000-0000-000000000001'
      );
      const m = res?.metrics || res;
      if (m) {
        const comm = mapCommission(res?.commission) || homeOverviewMock.commission;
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
          : homeOverviewMock.topAgents;

        const split = res?.split
          ? {
              total: Number(res.split.total) || homeOverviewMock.split.total,
              currency: res.split.currency || 'USD',
              sampleTicket: res.split.sampleTicket || '88812345',
              you: {
                amount: Number(res.split.you?.amount) || 0,
                pct: Number(res.split.you?.pct) || 0
              },
              f1: {
                count: res.split.f1?.count ?? 0,
                amount: Number(res.split.f1?.amount) || 0,
                pct: Number(res.split.f1?.pct) || 0
              },
              f2: {
                count: res.split.f2?.count ?? 0,
                amount: Number(res.split.f2?.amount) || 0,
                pct: Number(res.split.f2?.pct) || 0
              }
            }
          : homeOverviewMock.split;

        const actions =
          Array.isArray(res?.actions) && res.actions.length > 0
            ? mapActions(res.actions)
            : homeOverviewMock.actions;

        return {
          ...homeOverviewMock,
          commission: comm,
          wallet: {
            ...homeOverviewMock.wallet,
            balance: Number(m.availableBalance) || homeOverviewMock.wallet.balance
          },
          stats: {
            ...homeOverviewMock.stats,
            volumeLots: Number(m.totalVolume) || homeOverviewMock.stats.volumeLots,
            f1Count:
              typeof m.f1MembersCount === 'number'
                ? m.f1MembersCount
                : homeOverviewMock.stats.f1Count,
            f2Count:
              typeof m.f2MembersCount === 'number'
                ? m.f2MembersCount
                : homeOverviewMock.stats.f2Count
          },
          topAgents,
          split,
          actions
        };
      }
    } catch {
      // Non-fatal fallback
    }
    return homeOverviewMock;
  }

  async getOverviewF1(): Promise<F1HomeOverview> {
    try {
      const res = await this.get<any>(
        '/analytics/overview/00000000-0000-0000-0000-000000005101/10000000-0000-0000-0000-000000000002'
      );
      const m = res?.metrics || res;
      if (m) {
        const comm = mapCommission(res?.commission) || homeOverviewF1Mock.commission;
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
          : homeOverviewF1Mock.topTraders;

        const split = res?.split
          ? {
              total: Number(res.split.total) || homeOverviewF1Mock.split.total,
              currency: res.split.currency || 'USD',
              sampleTicket: res.split.sampleTicket || '88812345',
              r2Rate: Number(res.split.r2Rate) || 40,
              you: {
                amount: Number(res.split.you?.amount) || 0,
                pct: Number(res.split.you?.pct) || 0
              },
              traders: {
                count: res.split.traders?.count ?? 0,
                amount: Number(res.split.traders?.amount) || 0,
                pct: Number(res.split.traders?.pct) || 0
              }
            }
          : homeOverviewF1Mock.split;

        const actions =
          Array.isArray(res?.actions) && res.actions.length > 0
            ? mapActions(res.actions)
            : homeOverviewF1Mock.actions;

        return {
          ...homeOverviewF1Mock,
          commission: comm,
          wallet: {
            ...homeOverviewF1Mock.wallet,
            balance: Number(m.availableBalance) || homeOverviewF1Mock.wallet.balance
          },
          stats: {
            ...homeOverviewF1Mock.stats,
            volumeLots: Number(m.totalVolume) || homeOverviewF1Mock.stats.volumeLots,
            traders:
              typeof m.f2MembersCount === 'number'
                ? m.f2MembersCount
                : homeOverviewF1Mock.stats.traders
          },
          topTraders,
          split,
          actions
        };
      }
    } catch {
      // Non-fatal fallback
    }
    return homeOverviewF1Mock;
  }

  async getOverviewF2(): Promise<F2HomeOverview> {
    try {
      const res = await this.get<any>(
        '/analytics/overview/00000000-0000-0000-0000-000000005101/10000000-0000-0000-0000-000000000003'
      );
      const m = res?.metrics || res;
      if (m) {
        const comm = mapCommission(res?.commission);
        const rebate = comm
          ? {
              ...homeOverviewF2Mock.rebate,
              ...comm,
              received: comm.total,
              clawedBack: homeOverviewF2Mock.rebate.clawedBack
            }
          : homeOverviewF2Mock.rebate;

        return {
          ...homeOverviewF2Mock,
          rebate,
          wallet: {
            ...homeOverviewF2Mock.wallet,
            balance: Number(m.availableBalance) || homeOverviewF2Mock.wallet.balance
          }
        };
      }
    } catch {
      // Non-fatal fallback
    }
    return homeOverviewF2Mock;
  }

  async getOverviewF2Unlinked(): Promise<F2UnlinkedHomeOverview> {
    return homeOverviewF2UnlinkedMock;
  }
}

export const homeService = new HomeService();
