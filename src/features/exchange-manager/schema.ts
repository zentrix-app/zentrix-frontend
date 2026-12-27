import { z } from 'zod';
import { FlowDtoSchema } from '@/features/network/schema';

const walletTreeMemberSchema = z.looseObject({
  id: z.string(),
  user_name: z.string().nullish(),
  user_email: z.string().nullish(),
  role: z.string().nullish(),
  rebate_rate: z.union([z.string(), z.number()]).nullish(),
  // Lots; an F1's already include their traders
  total_lots: z.union([z.string(), z.number()]).nullish()
});

const walletTreeDownlineSchema = walletTreeMemberSchema.extend({
  parent_tenant_user_id: z.string().nullish(),
  // What an F0 viewer keeps, on a backend without `flow`
  viewer_commission: z.union([z.string(), z.number()]).nullish(),
  flow: FlowDtoSchema
});

export const walletTreeSchema = z.looseObject({
  viewer: walletTreeMemberSchema,
  downlines: z.array(walletTreeDownlineSchema).nullish()
});

const commissionSchema = z.looseObject({
  total: z.unknown().optional(),
  points: z.array(z.looseObject({ date: z.string(), value: z.unknown() })).catch([])
});
const overviewPayloadSchema = z.looseObject({
  metrics: z.looseObject({ totalVolume: z.unknown().optional() }).nullish(),
  commission: commissionSchema.nullish()
});
export const analyticsOverviewSchema = z.looseObject({
  data: overviewPayloadSchema.nullish(),
  metrics: overviewPayloadSchema.shape.metrics,
  commission: overviewPayloadSchema.shape.commission
});

export const tradeSchema = z.looseObject({
  ticket: z.union([z.string(), z.number()]).optional(),
  tradingAccountNumber: z.union([z.string(), z.number()]).nullish(),
  tenant_user_id: z.string().nullish(),
  closeTime: z.union([z.string(), z.number()]).nullish(),
  rebateUsd: z.unknown().optional(),
  lots: z.unknown().optional()
});
export const tradesSchema = z.array(tradeSchema);

export type WalletTreeDto = z.output<typeof walletTreeSchema>;
export type AnalyticsOverviewDto = z.output<typeof analyticsOverviewSchema>;
export type TradeDto = z.output<typeof tradeSchema>;
