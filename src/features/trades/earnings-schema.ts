import { z } from 'zod';
import { PersonaTier } from '@/lib/view-persona';
import { EarningsGroupKind, type EarningsSummary, type MyRates } from './earnings-types';
import { decimalSchema } from './schema';

const sumSchema = z.object({
  total: decimalSchema,
  branch: decimalSchema,
  agent: decimalSchema,
  trader: decimalSchema,
  mine: decimalSchema
});

const groupSchema = sumSchema.extend({
  kind: z.enum(EarningsGroupKind).catch(EarningsGroupKind.OTHER)
});

export const earningsSummarySchema = z.looseObject({
  role: z.enum(PersonaTier),
  days: z.number(),
  mine: z.looseObject({
    recalled: decimalSchema,
    net: decimalSchema,
    held: decimalSchema,
    released: decimalSchema
  }),
  trades: z.number(),
  lots: decimalSchema,
  perLot: decimalSchema.nullish(),
  sum: sumSchema.nullish(),
  groups: z.array(groupSchema).nullish()
});

const dealSchema = z.looseObject({ rate: decimalSchema }).nullable();

export const myRatesSchema = z.looseObject({
  role: z.enum(PersonaTier),
  received: dealSchema,
  given: dealSchema,
  earns: z.boolean()
});

export function mapEarningsSummary(dto: z.output<typeof earningsSummarySchema>): EarningsSummary {
  const isTrader = dto.role === PersonaTier.F2;
  const { net, recalled, held, released } = dto.mine;
  return {
    role: dto.role,
    days: dto.days,
    mine: { net, recalled, held, released },
    trades: dto.trades,
    lots: dto.lots,
    perLot: isTrader ? (dto.perLot ?? null) : null,
    // An F2 is never shown the money of other people
    sum: isTrader ? null : (dto.sum ?? null),
    groups: isTrader ? [] : (dto.groups ?? [])
  };
}

export function mapMyRates(dto: z.output<typeof myRatesSchema>): MyRates {
  const { role, received, given, earns } = dto;
  return { role, received, given, earns };
}
