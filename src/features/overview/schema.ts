import { z } from 'zod';

/** Backend sometimes sends numeric metrics as strings or null; coerce like the legacy mapper. */
const lenientNumber = z
  .unknown()
  .optional()
  .transform((value) => Number(value) || 0);

export const overviewMetricDataSchema = z.looseObject({
  totalVolume: lenientNumber,
  totalVolumeChangePercent: lenientNumber,
  actualProfit: lenientNumber,
  actualProfitChangePercent: lenientNumber,
  accumulatedCommissionF0: lenientNumber,
  f1MembersCount: lenientNumber,
  f2MembersCount: lenientNumber,
  availableBalance: z
    .unknown()
    .optional()
    .transform((value) => (value === undefined ? undefined : Number(value) || 0))
});

export const exchangeProfitItemSchema = z.looseObject({
  name: z.string(),
  profit: z.number().optional(),
  percentage: z.number().optional(),
  value: z.number().optional(),
  fill: z.string().optional()
});

export const exchangeVolumeItemSchema = z.looseObject({
  exchange: z.string(),
  volume: z.number(),
  percent: z.number().optional(),
  fill: z.string().optional()
});

export const exchangeProfitListSchema = z.array(exchangeProfitItemSchema);
export const exchangeVolumeListSchema = z.array(exchangeVolumeItemSchema);

export const overviewAnalyticsResponseSchema = z.looseObject({
  metrics: overviewMetricDataSchema,
  profitByExchange: exchangeProfitListSchema.default([]),
  volumeByExchange: exchangeVolumeListSchema.default([])
});
