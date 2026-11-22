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
      const res = await this.get<OverviewAnalyticsResponse>('/overview');
      if (res && res.metrics) {
        // Backend may also send availableBalance and send numbers as strings
        const raw: OverviewMetricData & { availableBalance?: number } = res.metrics;
        const metrics: OverviewMetricData & { availableBalance: number } = {
          ...raw,
          totalVolume: Number(raw.totalVolume) || 0,
          totalVolumeChangePercent: Number(raw.totalVolumeChangePercent) || 0,
          actualProfit: Number(raw.actualProfit) || 0,
          actualProfitChangePercent: Number(raw.actualProfitChangePercent) || 0,
          accumulatedCommissionF0: Number(raw.accumulatedCommissionF0) || 0,
          f1MembersCount: Number(raw.f1MembersCount) || 0,
          f2MembersCount: Number(raw.f2MembersCount) || 0,
          availableBalance: Number(raw.availableBalance) || 0
        };
        return { ...res, metrics };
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
