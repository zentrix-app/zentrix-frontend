import { z } from 'zod';
import { ClawbackReason } from '@/config/constants';
import { PersonaTier } from '@/lib/view-persona';
import { RecipientRole, ShareState, TradeScope, TradeStatus, ZeroReason } from './types';

// The backend serialises decimals as numbers or strings; mappers coerce with Number()
const looseNumberSchema = z.union([z.number(), z.string()]).nullish();

// An amount that must be a real number: a malformed one is never shown as 0
export const decimalSchema = z
  .union([z.number(), z.string().min(1)])
  .transform(Number)
  .pipe(z.number());

// Missing or malformed as a whole falls back to the older fields instead of failing the page
const ownShareFields = {
  viewerRole: z.enum(PersonaTier).nullish().catch(undefined),
  mine: z
    .looseObject({
      amount: decimalSchema,
      recalled: decimalSchema,
      net: decimalSchema,
      state: z.enum(ShareState),
      zeroReason: z.enum(ZeroReason).nullish().catch(null),
      releasedAt: z.string().nullish()
    })
    .nullish()
    .catch(undefined),
  split: z
    .looseObject({
      total: decimalSchema,
      r1: decimalSchema.nullish(),
      branch: decimalSchema,
      r2: decimalSchema.nullish(),
      agent: decimalSchema.nullish(),
      trader: decimalSchema.nullish(),
      master: decimalSchema.nullish()
    })
    .nullish()
    .catch(undefined),
  perLot: decimalSchema.nullish().catch(undefined)
};

// Brokers send upper-case codes; an unknown one names no reason instead of failing the page
export const clawbackReasonSchema = z
  .string()
  .transform((code) => code.toLowerCase())
  .pipe(z.enum(ClawbackReason))
  .nullish()
  .catch(undefined);

const clawbackDtoSchema = z.looseObject({
  reason: clawbackReasonSchema,
  at: z.string()
});

const recipientDtoSchema = z.looseObject({
  id: z.string(),
  name: z.string(),
  level: z.string(),
  role: z.enum(RecipientRole),
  sharePercent: looseNumberSchema,
  original: looseNumberSchema,
  clawback: looseNumberSchema
});

export const tradeDtoSchema = z.looseObject({
  scope: z.enum(TradeScope).nullish().catch(undefined),
  ticket: z.string(),
  symbol: z.string(),
  volume: looseNumberSchema,
  mt5Account: z.string().nullish(),
  broker: z.string().nullish(),
  currency: z.string().nullish(),
  status: z.enum(TradeStatus).nullish().catch(undefined),
  closedAt: z.string(),
  statementAt: z.string(),
  clawback: clawbackDtoSchema.nullish(),
  // exchange scope
  commission: looseNumberSchema,
  recipients: z.array(recipientDtoSchema).nullish(),
  // branch scope
  branchAmount: looseNumberSchema,
  // own scope
  rebate: looseNumberSchema,
  rebateClawback: looseNumberSchema,
  balanceAfterClawback: looseNumberSchema,
  ...ownShareFields
});

export const tradeListItemDtoSchema = z.looseObject({
  ticket: z.union([z.string(), z.number()]).transform(String),
  symbol: z.string().nullish(),
  lots: looseNumberSchema,
  type: z.string().nullish(),
  rebateUsd: looseNumberSchema,
  status: z.string().nullish(),
  closeTime: z.string().nullish(),
  tradingAccountNumber: z.union([z.string(), z.number()]).transform(String).nullish(),
  traderId: z.union([z.string(), z.number()]).transform(String).nullish(),
  trader_id: z.union([z.string(), z.number()]).transform(String).nullish(),
  traderName: z.string().nullish(),
  trader_name: z.string().nullish(),
  traderRole: z.string().nullish(),
  trader_role: z.string().nullish(),
  agentId: z.union([z.string(), z.number()]).transform(String).nullish(),
  agent_id: z.union([z.string(), z.number()]).transform(String).nullish(),
  agentName: z.string().nullish(),
  agent_name: z.string().nullish(),
  // Owner of the trading account
  tenant_user_id: z.string().nullish(),
  ...ownShareFields
});

export const tradeListDtoSchema = z.array(tradeListItemDtoSchema);

export type TradeDto = z.infer<typeof tradeDtoSchema>;
export type TradeListItemDto = z.infer<typeof tradeListItemDtoSchema>;
export type TradeRecipientDto = z.infer<typeof recipientDtoSchema>;
export type TradeClawbackDto = z.infer<typeof clawbackDtoSchema>;
