import type {
  ExchangeProfitItem,
  ExchangeVolumeItem,
  OverviewAnalyticsResponse,
  OverviewMetricData
} from './types';

export const EXCHANGE_COLORS = {
  BINANCE: '#F3BA2F',
  BYBIT: '#FF9900',
  OKX: '#3E4149',
  BINGX: '#6366F1'
} as const;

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
      { name: 'Binance', value: 100, fill: EXCHANGE_COLORS.BINANCE },
      { name: 'Bybit', value: 55, fill: EXCHANGE_COLORS.BYBIT },
      { name: 'OKX', value: 0, fill: EXCHANGE_COLORS.OKX },
      { name: 'BingX', value: 25, fill: EXCHANGE_COLORS.BINGX }
    ];
  },

  getVolumeByExchange(): ExchangeVolumeItem[] {
    return [
      { exchange: 'binance', volume: 1254300, fill: EXCHANGE_COLORS.BINANCE },
      { exchange: 'bybit', volume: 845200, fill: EXCHANGE_COLORS.BYBIT },
      { exchange: 'okx', volume: 620400, fill: EXCHANGE_COLORS.OKX },
      { exchange: 'bingx', volume: 310500, fill: EXCHANGE_COLORS.BINGX }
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
