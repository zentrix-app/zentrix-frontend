import { BaseService } from '@/lib/services/base.service';
import { overviewFallbackAdapter } from './fallback';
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
  async getOverviewAnalytics(): Promise<OverviewAnalyticsResponse> {
    try {
      const res = await this.get<any>('/overview');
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
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        return overviewFallbackAdapter.getOverviewAnalytics();
      }
      throw err;
    }
  }

  /**
   * Fetch overview metric cards summary
   */
  async getOverviewMetrics(): Promise<OverviewMetricData> {
    if (process.env.NODE_ENV !== 'production') {
      return overviewFallbackAdapter.getOverviewMetrics();
    }
    return await this.get<OverviewMetricData>('/metrics');
  }

  /**
   * Fetch profit percentage statistics by exchange
   */
  async getProfitByExchange(): Promise<ExchangeProfitItem[]> {
    try {
      return await this.get<ExchangeProfitItem[]>('/exchanges/profit');
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        return overviewFallbackAdapter.getProfitByExchange();
      }
      throw err;
    }
  }

  /**
   * Fetch trade volume distribution by exchange
   */
  async getVolumeByExchange(): Promise<ExchangeVolumeItem[]> {
    try {
      return await this.get<ExchangeVolumeItem[]>('/exchanges/volume');
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        return overviewFallbackAdapter.getVolumeByExchange();
      }
      throw err;
    }
  }
}

export const analyticsService = new AnalyticsService();
