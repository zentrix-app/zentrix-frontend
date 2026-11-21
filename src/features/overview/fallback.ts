import { getExchangeMeta, TenantId } from '@/config/tenants.config';
import type {
  ExchangeProfitItem,
  ExchangeVolumeItem,
  OverviewAnalyticsResponse,
  OverviewMetricData
} from './types';

export const EXCHANGE_COLORS = {
  BINANCE: getExchangeMeta(TenantId.BINANCE).chartColor,
  BYBIT: getExchangeMeta(TenantId.BYBIT).chartColor,
  OKX: getExchangeMeta(TenantId.OKX).chartColor,
  BINGX: getExchangeMeta(TenantId.BINGX).chartColor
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
      {
        name: getExchangeMeta(TenantId.BINANCE).name,
        value: 100,
        fill: getExchangeMeta(TenantId.BINANCE).chartColor
      },
      {
        name: getExchangeMeta(TenantId.BYBIT).name,
        value: 55,
        fill: getExchangeMeta(TenantId.BYBIT).chartColor
      },
      {
        name: getExchangeMeta(TenantId.OKX).name,
        value: 0,
        fill: getExchangeMeta(TenantId.OKX).chartColor
      },
      {
        name: getExchangeMeta(TenantId.BINGX).name,
        value: 25,
        fill: getExchangeMeta(TenantId.BINGX).chartColor
      }
    ];
  },

  getVolumeByExchange(): ExchangeVolumeItem[] {
    return [
      {
        exchange: TenantId.BINANCE,
        volume: 1254300,
        fill: getExchangeMeta(TenantId.BINANCE).chartColor
      },
      {
        exchange: TenantId.BYBIT,
        volume: 845200,
        fill: getExchangeMeta(TenantId.BYBIT).chartColor
      },
      { exchange: TenantId.OKX, volume: 620400, fill: getExchangeMeta(TenantId.OKX).chartColor },
      { exchange: TenantId.BINGX, volume: 310500, fill: getExchangeMeta(TenantId.BINGX).chartColor }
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
