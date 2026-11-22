import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import type {
  TradeView,
  TradeDetail,
  BranchTradeDetail,
  OwnTradeDetail,
  TradeRecipient
} from './types';
import type { ViewPersona } from '@/lib/view-persona';
import { ACTIVE_TENANT } from '@/config/tenant';

const DEFAULT_USER_IDS: Record<ViewPersona, string> = {
  f0: '10000000-0000-0000-0000-000000000001',
  f1: '10000000-0000-0000-0000-000000000002',
  f2: '10000000-0000-0000-0000-000000000003',
  'f2-unlinked': '10000000-0000-0000-0000-000000000004'
};

export class TradesService extends BaseService {
  constructor() {
    super('/api/wallet');
  }

  async getTrade(
    ticket: string,
    persona: ViewPersona = 'f0',
    tenantId: string = ACTIVE_TENANT.id,
    tenantUserId?: string,
    options?: RequestOptions
  ): Promise<TradeView | null> {
    const userId = tenantUserId || DEFAULT_USER_IDS[persona];
    try {
      const data = await this.get<any>(`/trades/${tenantId}/${userId}/${ticket}`, options);
      if (!data) return null;
      return this.transformTradeResponse(data, persona);
    } catch {
      return null;
    }
  }

  private transformTradeResponse(raw: any, persona: ViewPersona): TradeView {
    const scope =
      raw.scope || (persona === 'f0' ? 'exchange' : persona === 'f1' ? 'branch' : 'own');
    const base = {
      ticket: raw.ticket,
      symbol: raw.symbol,
      volume: Number(raw.volume) || 0,
      mt5Account: raw.mt5Account || 'MT5-882190',
      broker: raw.broker || ACTIVE_TENANT.name,
      brokerUrl: raw.brokerUrl || '',
      currency: raw.currency || 'USD',
      status: raw.status || 'settled',
      closedAt: raw.closedAt,
      statementAt: raw.statementAt,
      clawback: raw.clawback
        ? {
            ratePercent: Number(raw.clawback.ratePercent) || 0,
            amount: Number(raw.clawback.amount) || 0,
            reason: raw.clawback.reason || 'scalping',
            reference: raw.clawback.reference,
            at: raw.clawback.at
          }
        : null
    };

    if (scope === 'exchange') {
      const recipients: TradeRecipient[] = (raw.recipients || []).map((r: any) => ({
        id: r.id,
        name: r.name,
        shortName: r.shortName,
        initials: r.initials,
        avatarTone: r.avatarTone,
        level: r.level,
        role: r.role,
        sharePercent: Number(r.sharePercent) || 0,
        original: Number(r.original) || 0,
        clawback: Number(r.clawback) || 0
      }));

      const detail: TradeDetail = {
        ...base,
        scope: 'exchange',
        commission: Number(raw.commission) || 0,
        splitRates: {
          r1: Number(raw.splitRates?.r1) || 70,
          r2: Number(raw.splitRates?.r2) || 40
        },
        recipients
      };
      return detail;
    }

    if (scope === 'branch') {
      const recipients: TradeRecipient[] = (raw.recipients || []).map((r: any) => ({
        id: r.id,
        name: r.name,
        shortName: r.shortName,
        initials: r.initials,
        avatarTone: r.avatarTone,
        level: r.level,
        role: r.role,
        sharePercent: Number(r.sharePercent) || 0,
        original: Number(r.original) || 0,
        clawback: Number(r.clawback) || 0
      }));

      const branchDetail: BranchTradeDetail = {
        ...base,
        scope: 'branch',
        branchAmount: Number(raw.branchAmount) || 0,
        traderRate: Number(raw.traderRate) || 40,
        recipients
      };
      return branchDetail;
    }

    const ownDetail: OwnTradeDetail = {
      ...base,
      scope: 'own',
      rebate: Number(raw.rebate) || 0,
      rebateClawback: Number(raw.rebateClawback) || 0,
      balanceAfterClawback: Number(raw.balanceAfterClawback) || 0
    };
    return ownDetail;
  }
}

export const tradesService = new TradesService();
