import { ApiError, BaseService, type RequestOptions } from '@/lib/services/base.service';
import {
  TradeFetchStatus,
  type TradeFetchResult,
  type TradeView,
  type TradeViewer,
  type TradeDetail,
  type BranchTradeDetail,
  type OwnTradeDetail,
  type TradeRecipient
} from './types';
import type { ViewPersona } from '@/lib/view-persona';
import { ACTIVE_TENANT } from '@/config/tenant';

const HTTP_UNAUTHORIZED = 401;
const NOT_FOUND_STATUSES = new Set([403, 404]);

function toFetchFailure(err: unknown): TradeFetchResult {
  const statusCode = err instanceof ApiError ? err.statusCode : undefined;
  if (statusCode === HTTP_UNAUTHORIZED) return { status: TradeFetchStatus.UNAUTHORIZED };
  // Out-of-scope trades (403) are indistinguishable from missing ones for the viewer
  if (statusCode && NOT_FOUND_STATUSES.has(statusCode)) {
    return { status: TradeFetchStatus.NOT_FOUND };
  }
  return {
    status: TradeFetchStatus.ERROR,
    message: err instanceof Error ? err.message : 'Failed to load trade'
  };
}

export class TradesService extends BaseService {
  constructor() {
    super('/api/wallet');
  }

  async getTrade(
    ticket: string,
    viewer: TradeViewer | null,
    persona: ViewPersona = 'f0',
    options?: RequestOptions
  ): Promise<TradeFetchResult> {
    if (!viewer) return { status: TradeFetchStatus.UNAUTHORIZED };
    const safeTicket = encodeURIComponent(ticket);
    // Without tenant claims (e.g. admin tokens) the backend resolves scope from the token
    const path =
      viewer.tenantId && viewer.tenantUserId
        ? `/trades/${viewer.tenantId}/${viewer.tenantUserId}/${safeTicket}`
        : `/trades/${safeTicket}`;

    try {
      const data = await this.get<any>(path, options);
      if (!data) return { status: TradeFetchStatus.NOT_FOUND };
      return { status: TradeFetchStatus.OK, trade: this.transformTradeResponse(data, persona) };
    } catch (err) {
      return toFetchFailure(err);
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
