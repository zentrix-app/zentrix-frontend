import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import type {
  ExchangeProfitItem,
  ExchangeVolumeItem,
  OverviewAnalyticsResponse,
  OverviewMetricData
} from './types';

export class AnalyticsService extends BaseService {
  constructor() {
    super('/api/analytics');
  }

  /**
   * Fetch complete dashboard overview analytics summary
   * Matches Go backend: GET /api/v1/analytics/overview
   */
  async getOverviewAnalytics(options?: RequestOptions): Promise<OverviewAnalyticsResponse> {
    try {
      const res = await this.get<any>('/overview', options);
      if (res && res.metrics) {
        return {
          ...res,
          metrics: {
            ...res.metrics,
            totalVolume: Number(res.metrics.totalVolume) || 0,
            totalVolumeChangePercent: Number(res.metrics.totalVolumeChangePercent) || 0,
            actualProfit: Number(res.metrics.actualProfit) || 0,
            actualProfitChangePercent: Number(res.metrics.actualProfitChangePercent) || 0,
            accumulatedCommissionF0: Number(res.metrics.accumulatedCommissionF0) || 0,
            f1MembersCount: Number(res.metrics.f1MembersCount) || 0,
            f2MembersCount: Number(res.metrics.f2MembersCount) || 0,
            availableBalance: Number(res.metrics.availableBalance) || 0
          }
        };
      }
      return res;
    } catch {
      return {
        metrics: {
          totalVolume: 0,
          totalVolumeChangePercent: 0,
          actualProfit: 0,
          actualProfitChangePercent: 0,
          accumulatedCommissionF0: 0,
          f1MembersCount: 0,
          f2MembersCount: 0
        },
        profitByExchange: [],
        volumeByExchange: []
      };
    }
  }

  /**
   * Fetch overview metric cards summary
   */
  async getOverviewMetrics(options?: RequestOptions): Promise<OverviewMetricData> {
    try {
      return await this.get<OverviewMetricData>('/metrics', options);
    } catch {
      return {
        totalVolume: 0,
        totalVolumeChangePercent: 0,
        actualProfit: 0,
        actualProfitChangePercent: 0,
        accumulatedCommissionF0: 0,
        f1MembersCount: 0,
        f2MembersCount: 0
      };
    }
  }

  /**
   * Fetch profit percentage statistics by exchange
   */
  async getProfitByExchange(options?: RequestOptions): Promise<ExchangeProfitItem[]> {
    try {
      return await this.get<ExchangeProfitItem[]>('/exchanges/profit', options);
    } catch {
      return [];
    }
  }

  /**
   * Fetch trade volume distribution by exchange
   */
  async getVolumeByExchange(options?: RequestOptions): Promise<ExchangeVolumeItem[]> {
    try {
      return await this.get<ExchangeVolumeItem[]>('/exchanges/volume', options);
    } catch {
      return [];
    }
  }
}

export const analyticsService = new AnalyticsService();
