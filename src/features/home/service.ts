import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import {
  HOME_DEFAULT_CURRENCY,
  HOME_MONTH_TRADES_LIMIT,
  HOME_RECENT_TRADES_LIMIT
} from './constants';
import type { OverviewAnalyticsDto, TradeListItemDto, WalletBalanceDto } from './dto';
import {
  buildGreeting,
  deriveNegativeBalance,
  findInviteAction,
  mapActions,
  mapCommission,
  mapMetricChanges,
  mapRecentTrades,
  mapSplitF0,
  mapSplitF1,
  mapTopAgents,
  mapTopTraders,
  mapWallet,
  sumLotsInMonth,
  toNumber
} from './mappers';
import type { F1HomeOverview, F2HomeOverview, F2UnlinkedHomeOverview, HomeOverview } from './types';

// Errors propagate so the views show an error state instead of invented figures
export class HomeService extends BaseService {
  constructor() {
    super('/api/wallet');
  }

  private getAnalytics(tenantId: string, tenantUserId: string, options?: RequestOptions) {
    return this.get<OverviewAnalyticsDto>(
      `/analytics/overview/${tenantId}/${tenantUserId}`,
      options
    );
  }

  private getBalance(tenantId: string, tenantUserId: string, options?: RequestOptions) {
    return this.get<WalletBalanceDto>(`/balances/${tenantId}/${tenantUserId}`, options);
  }

  private getTrades(
    tenantId: string,
    tenantUserId: string,
    limit: number,
    options?: RequestOptions
  ) {
    return this.get<TradeListItemDto[]>(`/trades/${tenantId}/${tenantUserId}`, { limit }, options);
  }

  async getOverviewF0(
    tenantId: string,
    tenantUserId: string,
    options?: RequestOptions
  ): Promise<HomeOverview> {
    const [res, balance] = await Promise.all([
      this.getAnalytics(tenantId, tenantUserId, options),
      this.getBalance(tenantId, tenantUserId, options)
    ]);
    const base = mapMetricChanges(res?.metrics);
    const split = mapSplitF0(res?.split);

    return {
      greeting: buildGreeting(),
      commission: mapCommission(res?.commission),
      wallet: mapWallet(res?.metrics, balance),
      stats: {
        volumeLots: base.volumeLots,
        volumeChangePct: base.volumeChangePct,
        volumeSeries: [],
        paidTotal: split.total,
        paidCurrency: split.currency,
        paidChangePct: null,
        paidSeries: [],
        members: base.f1Count + base.f2Count,
        f1Count: base.f1Count,
        f2Count: base.f2Count,
        membersDelta: null,
        membersSeries: []
      },
      split,
      actions: mapActions(res?.actions),
      topAgents: mapTopAgents(res?.topAgents),
      activity: []
    };
  }

  async getOverviewF1(
    tenantId: string,
    tenantUserId: string,
    options?: RequestOptions
  ): Promise<F1HomeOverview> {
    const [res, balance] = await Promise.all([
      this.getAnalytics(tenantId, tenantUserId, options),
      this.getBalance(tenantId, tenantUserId, options)
    ]);
    const base = mapMetricChanges(res?.metrics);
    const split = mapSplitF1(res?.split);
    const actions = mapActions(res?.actions);
    const invite = findInviteAction(actions);

    return {
      greeting: buildGreeting(),
      commission: mapCommission(res?.commission),
      wallet: mapWallet(res?.metrics, balance),
      stats: {
        volumeLots: base.volumeLots,
        volumeChangePct: base.volumeChangePct,
        volumeSeries: [],
        branchTotal: split.total,
        branchChangePct: null,
        branchSeries: [],
        traders: base.f2Count,
        tradersActive: null,
        linkedThisMonth: invite ? invite.linkedThisMonth : null,
        tradersSeries: []
      },
      split,
      actions,
      topTraders: mapTopTraders(res?.topTraders),
      activity: []
    };
  }

  async getOverviewF2(
    tenantId: string,
    tenantUserId: string,
    options?: RequestOptions
  ): Promise<F2HomeOverview> {
    const [res, balance, trades] = await Promise.all([
      this.getAnalytics(tenantId, tenantUserId, options),
      this.getBalance(tenantId, tenantUserId, options),
      this.getTrades(tenantId, tenantUserId, HOME_RECENT_TRADES_LIMIT, options)
    ]);
    const base = mapMetricChanges(res?.metrics);
    const wallet = mapWallet(res?.metrics, balance);

    return {
      greeting: buildGreeting(),
      rebate: mapCommission(res?.commission),
      wallet,
      negativeBalance: deriveNegativeBalance(wallet, trades),
      stats: {
        volumeLots: base.volumeLots,
        volumeChangePct: base.volumeChangePct,
        volumeSeries: [],
        withdrawnTotal: wallet.withdrawnTotal,
        currency: wallet.currency
      },
      agent: null,
      accounts: [],
      trades: mapRecentTrades(trades)
    };
  }

  async getOverviewF2Unlinked(
    tenantId: string,
    tenantUserId: string,
    options?: RequestOptions
  ): Promise<F2UnlinkedHomeOverview> {
    const [balance, trades] = await Promise.all([
      this.getBalance(tenantId, tenantUserId, options),
      this.getTrades(tenantId, tenantUserId, HOME_MONTH_TRADES_LIMIT, options)
    ]);

    return {
      greeting: buildGreeting(),
      volumeLots: sumLotsInMonth(trades),
      volumeSeries: [],
      // Unlinked traders earn no rebate (user-spec §2)
      rebate: 0,
      available: toNumber(balance?.available_balance),
      withdrawnTotal: toNumber(balance?.total_withdrawn),
      currency: balance?.currency || HOME_DEFAULT_CURRENCY
    };
  }
}

export const homeService = new HomeService();
