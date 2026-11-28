import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import { parseResponse } from '@/lib/services/parse';
import { EMPTY_OVERVIEW_METRICS, emptyOverviewAnalytics, withAvailableBalance } from './mappers';
import {
  exchangeProfitListSchema,
  exchangeVolumeListSchema,
  overviewAnalyticsResponseSchema,
  overviewMetricDataSchema
} from './schema';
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
      const res = await this.get<unknown>('/overview', options);
      return withAvailableBalance(
        parseResponse(overviewAnalyticsResponseSchema, res, 'GET /analytics/overview')
      );
    } catch {
      return emptyOverviewAnalytics();
    }
  }

  /**
   * Fetch overview metric cards summary
   */
  async getOverviewMetrics(options?: RequestOptions): Promise<OverviewMetricData> {
    try {
      const res = await this.get<unknown>('/metrics', options);
      return parseResponse(overviewMetricDataSchema, res, 'GET /analytics/metrics');
    } catch {
      return { ...EMPTY_OVERVIEW_METRICS };
    }
  }

  /**
   * Fetch profit percentage statistics by exchange
   */
  async getProfitByExchange(options?: RequestOptions): Promise<ExchangeProfitItem[]> {
    try {
      const res = await this.get<unknown>('/exchanges/profit', options);
      return parseResponse(exchangeProfitListSchema, res, 'GET /analytics/exchanges/profit');
    } catch {
      return [];
    }
  }

  /**
   * Fetch trade volume distribution by exchange
   */
  async getVolumeByExchange(options?: RequestOptions): Promise<ExchangeVolumeItem[]> {
    try {
      const res = await this.get<unknown>('/exchanges/volume', options);
      return parseResponse(exchangeVolumeListSchema, res, 'GET /analytics/exchanges/volume');
    } catch {
      return [];
    }
  }
}

export const analyticsService = new AnalyticsService();
