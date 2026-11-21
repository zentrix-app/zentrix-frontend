import { BaseService } from '@/lib/services/base.service';
import type {
  TradeView,
  TradeDetail,
  BranchTradeDetail,
  OwnTradeDetail,
  TradeRecipient
} from './types';
import { getMockTrade, DEFAULT_TRADE_TICKET } from './mock';
import type { ViewPersona } from '@/lib/view-persona';
import { SHELL_PERSONAS } from '@/components/layout/portal-shell-mock';

export class TradesService extends BaseService {
  constructor() {
    super('/api/wallet');
  }

  async getTrade(
    ticket: string = DEFAULT_TRADE_TICKET,
    persona: ViewPersona = 'f0'
  ): Promise<TradeView | null> {
    const shell = SHELL_PERSONAS[persona];
    const path = shell
      ? `/trades/${shell.tenantId}/${shell.tenantUserId}/${ticket}`
      : `/trades/${ticket}`;

    try {
      const data = await this.get<any>(path);
      if (!data) {
        return getMockTrade(ticket, persona);
      }
      return this.transformTradeResponse(data, persona);
    } catch {
      return getMockTrade(ticket, persona);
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
      broker: raw.broker || 'Exness',
      brokerUrl: raw.brokerUrl || 'https://www.exness.com',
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
