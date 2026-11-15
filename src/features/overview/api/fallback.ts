import type {
  ExchangeProfitItem,
  ExchangeVolumeItem,
  OverviewAnalyticsResponse,
  OverviewMetricData
} from './types';

export const overviewFallbackAdapter = {
  getOverviewMetrics(): OverviewMetricData {
    return {
      totalVolume: 3030400,
      totalVolumeChangePercent: 18.4,
      actualProfit: 141316,
      actualProfitChangePercent: 12.1,
      accumulatedCommissionF0: 81342,
      f1MembersCount: 11,
      f2MembersCount: 39
    };
  },

  getProfitByExchange(): ExchangeProfitItem[] {
    return [
      { name: 'Binance', value: 100, fill: '#F3BA2F' },
      { name: 'Bybit', value: 55, fill: '#FF9900' },
      { name: 'OKX', value: 0, fill: '#3E4149' },
      { name: 'BingX', value: 25, fill: '#6366F1' }
    ];
  },

  getVolumeByExchange(): ExchangeVolumeItem[] {
    return [
      { exchange: 'binance', volume: 1254300, fill: '#F3BA2F' },
      { exchange: 'bybit', volume: 845200, fill: '#FF9900' },
      { exchange: 'okx', volume: 620400, fill: '#3E4149' },
      { exchange: 'bingx', volume: 310500, fill: '#6366F1' }
    ];
  },

  getOverviewAnalytics(): OverviewAnalyticsResponse {
    return {
      metrics: this.getOverviewMetrics(),
      profitByExchange: this.getProfitByExchange(),
      volumeByExchange: this.getVolumeByExchange()
    };
  }
};
