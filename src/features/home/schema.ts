import { z } from 'zod';

/** Lenient numeric field: the backend sends numbers or numeric strings; anything else is ignored. */
const numLike = z.union([z.number(), z.string()]).optional().catch(undefined);
const strictNumber = z.number().optional().catch(undefined);
const text = z.string().optional().catch(undefined);
const idLike = z.union([z.string(), z.number()]).transform(String).optional().catch(undefined);
const flag = z.unknown().optional().catch(undefined);

const commissionPointSchema = z.looseObject({
  date: text,
  weekday: text,
  value: numLike,
  previousDate: text,
  previousValue: numLike,
  isToday: flag
});

const commissionSchema = z.looseObject({
  total: numLike,
  currency: text,
  changePct: numLike,
  today: numLike,
  avgPerDay: numLike,
  chartMax: numLike,
  points: z.array(commissionPointSchema).optional().catch(undefined)
});

const avatarSchema = {
  id: idLike,
  name: text,
  initials: text,
  tone: numLike,
  lots: numLike,
  keepAmount: numLike
};

const topAgentSchema = z.looseObject({ ...avatarSchema, r1Rate: numLike });
const topTraderSchema = z.looseObject({
  ...avatarSchema,
  traderAmount: numLike,
  isNew: flag
});

const splitPartSchema = z
  .looseObject({ amount: numLike, pct: numLike, count: numLike })
  .optional()
  .catch(undefined);

const splitSchema = z.looseObject({
  total: numLike,
  currency: text,
  sampleTicket: text,
  r2Rate: numLike,
  you: splitPartSchema,
  f1: splitPartSchema,
  f2: splitPartSchema,
  traders: splitPartSchema
});

const metricsShape = {
  totalVolume: numLike,
  totalVolumeChangePercent: numLike,
  actualProfit: numLike,
  availableBalance: numLike,
  totalWithdrawn: numLike,
  volumeChangePct: numLike,
  paidChangePct: numLike,
  f1MembersCount: strictNumber,
  f2MembersCount: strictNumber
};

const metricsSchema = z.looseObject(metricsShape);

/**
 * Overview payload. Metrics may live under `metrics` or at the top level
 * (older gateway shape), so the same fields are accepted in both places.
 */
const overviewObjectSchema = z.looseObject({
  ...metricsShape,
  metrics: metricsSchema.optional().catch(undefined),
  userName: text,
  sampleTicket: text,
  commission: commissionSchema.optional().catch(undefined),
  topAgents: z.array(topAgentSchema).optional().catch(undefined),
  topTraders: z.array(topTraderSchema).optional().catch(undefined),
  actions: z.array(z.unknown()).optional().catch(undefined),
  split: splitSchema.optional().catch(undefined)
});

/** Never throws: a non-object payload becomes `null`, which maps to the empty overview. */
export const overviewResponseSchema = overviewObjectSchema.nullable().catch(null);

export const balancesResponseSchema = z
  .looseObject({
    available_balance: numLike,
    pending_balance: numLike,
    total_withdrawn: numLike,
    currency: text
  })
  .nullable()
  .catch(null);

const tradeItemSchema = z.looseObject({
  ticket: idLike,
  symbol: text,
  lots: numLike,
  type: text,
  rebateUsd: numLike,
  status: text,
  closeTime: text,
  tradingAccountNumber: idLike
});

/** A malformed list becomes `null`, which maps to no trades. */
export const tradesResponseSchema = z.array(tradeItemSchema).nullable().catch(null);

export type OverviewDto = z.output<typeof overviewObjectSchema>;
export type MetricsDto = z.output<typeof metricsSchema>;
export type CommissionDto = z.output<typeof commissionSchema>;
export type SplitDto = z.output<typeof splitSchema>;
export type TopAgentDto = z.output<typeof topAgentSchema>;
export type TopTraderDto = z.output<typeof topTraderSchema>;
export type BalancesDto = z.output<typeof balancesResponseSchema>;
export type TradeItemDto = z.output<typeof tradeItemSchema>;
