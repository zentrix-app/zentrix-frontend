import { z } from 'zod';
import { BrokerWalletType } from './types';

/**
 * Backend DTOs. Loose objects keep unknown fields; optional/nullable mirrors the
 * gateway, which is inconsistent between the wallet endpoints and the legacy broker ones.
 */

export const brokerWalletSchema = z.looseObject({
  walletId: z.string(),
  walletType: z.enum(BrokerWalletType),
  walletAddress: z.string(),
  label: z.string().nullable(),
  isActive: z.boolean()
});

export const brokerSummarySchema = z.looseObject({
  brokerId: z.string().optional(),
  name: z.string(),
  slug: z.string(),
  webhookUrl: z.string().nullish(),
  refApiUrl: z.string().nullish(),
  isActive: z.boolean().default(false),
  wallets: z.array(brokerWalletSchema).optional()
});
export const brokersSchema = z.array(brokerSummarySchema);

const walletTreeMemberSchema = z.looseObject({
  id: z.string(),
  user_name: z.string().nullish(),
  user_email: z.string(),
  role: z.string().nullish(),
  rebate_rate: z.union([z.string(), z.number()]).nullish()
});

const walletTreeDownlineSchema = walletTreeMemberSchema.extend({
  parent_tenant_user_id: z.string().nullish()
});

export const walletTreeSchema = z.looseObject({
  viewer: walletTreeMemberSchema,
  downlines: z.array(walletTreeDownlineSchema).nullish()
});

export const legacyTreeSchema = z.looseObject({
  nodes: z.array(
    z.looseObject({
      id: z.string(),
      email: z.string(),
      tier: z.string().nullish(),
      rebateRate: z.number().optional(),
      walletAddress: z.string().nullish()
    })
  ),
  edges: z.array(z.looseObject({ source: z.string(), target: z.string() }))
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
  closeTime: z.union([z.string(), z.number()]).nullish(),
  rebateUsd: z.unknown().optional(),
  lots: z.unknown().optional()
});
export const tradesSchema = z.array(tradeSchema);

export type WalletTreeDto = z.output<typeof walletTreeSchema>;
export type LegacyTreeDto = z.output<typeof legacyTreeSchema>;
export type AnalyticsOverviewDto = z.output<typeof analyticsOverviewSchema>;
export type TradeDto = z.output<typeof tradeSchema>;
