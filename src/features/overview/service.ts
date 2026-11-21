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
      return await this.get<OverviewAnalyticsResponse>('/overview');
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
    try {
      return await this.get<OverviewMetricData>('/metrics');
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        return overviewFallbackAdapter.getOverviewMetrics();
      }
      throw err;
    }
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
