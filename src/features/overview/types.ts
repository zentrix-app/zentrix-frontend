import type { z } from 'zod';
import type {
  exchangeProfitItemSchema,
  exchangeVolumeItemSchema,
  overviewAnalyticsResponseSchema,
  overviewMetricDataSchema
} from './schema';

type ParsedMetricData = z.output<typeof overviewMetricDataSchema>;

export type OverviewMetricData = Omit<ParsedMetricData, 'availableBalance'> & {
  availableBalance?: number;
};
export type ExchangeProfitItem = z.output<typeof exchangeProfitItemSchema>;
export type ExchangeVolumeItem = z.output<typeof exchangeVolumeItemSchema>;
export type OverviewAnalyticsResponse = Omit<
  z.output<typeof overviewAnalyticsResponseSchema>,
  'metrics'
> & { metrics: OverviewMetricData };
