export interface OverviewMetricData {
  totalVolume: number;
  totalVolumeChangePercent: number;
  actualProfit: number;
  actualProfitChangePercent: number;
  accumulatedCommissionF0: number;
  f1MembersCount: number;
  f2MembersCount: number;
}

export interface ExchangeProfitItem {
  name: string;
  value: number;
  fill: string;
}

export interface ExchangeVolumeItem {
  exchange: string;
  volume: number;
  fill: string;
}

export interface OverviewAnalyticsResponse {
  metrics: OverviewMetricData;
  profitByExchange: ExchangeProfitItem[];
  volumeByExchange: ExchangeVolumeItem[];
}
