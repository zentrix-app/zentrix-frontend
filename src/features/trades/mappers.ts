import { ClawbackReason } from '@/config/constants';
import { ACTIVE_TENANT } from '@/config/tenant';
import type { ViewPersona } from '@/lib/view-persona';
import {
  DEFAULT_MT5_ACCOUNT,
  DEFAULT_SPLIT_R1_PERCENT,
  DEFAULT_SPLIT_R2_PERCENT,
  DEFAULT_TRADE_CURRENCY,
  DEFAULT_TRADE_STATUS,
  DEFAULT_TRADER_RATE_PERCENT,
  FALLBACK_TRADE_SCOPE,
  SCOPE_BY_PERSONA
} from './constants';
import type { TradeClawbackDto, TradeDto, TradeRecipientDto } from './schema';
import {
  TradeScopeEnum,
  type AvatarTone,
  type BranchTradeDetail,
  type OwnTradeDetail,
  type TradeClawback,
  type TradeDetail,
  type TradeRecipient,
  type TradeView
} from './types';

type LooseNumber = number | string | null | undefined;

/** Number() coercion where NaN and 0 fall back to the default (matches the legacy `|| default`). */
function num(value: LooseNumber, fallback = 0): number {
  return Number(value) || fallback;
}

function mapClawback(dto: TradeClawbackDto | null | undefined): TradeClawback | null {
  if (!dto) return null;
  return {
    ratePercent: num(dto.ratePercent),
    amount: num(dto.amount),
    reason: dto.reason || ClawbackReason.SCALPING,
    reference: dto.reference,
    at: dto.at
  };
}

function mapRecipient(dto: TradeRecipientDto): TradeRecipient {
  return {
    id: dto.id,
    name: dto.name,
    shortName: dto.shortName,
    initials: dto.initials,
    avatarTone: dto.avatarTone as AvatarTone,
    level: dto.level,
    role: dto.role,
    sharePercent: num(dto.sharePercent),
    original: num(dto.original),
    clawback: num(dto.clawback)
  };
}

function mapBase(dto: TradeDto) {
  return {
    ticket: dto.ticket,
    symbol: dto.symbol,
    volume: num(dto.volume),
    mt5Account: dto.mt5Account || DEFAULT_MT5_ACCOUNT,
    broker: dto.broker || ACTIVE_TENANT.name,
    brokerUrl: dto.brokerUrl || '',
    currency: dto.currency || DEFAULT_TRADE_CURRENCY,
    status: dto.status || DEFAULT_TRADE_STATUS,
    closedAt: dto.closedAt,
    statementAt: dto.statementAt,
    clawback: mapClawback(dto.clawback)
  };
}

type BaseFields = ReturnType<typeof mapBase>;

const SCOPE_MAPPERS: Record<TradeScopeEnum, (dto: TradeDto, base: BaseFields) => TradeView> = {
  [TradeScopeEnum.EXCHANGE]: (dto, base): TradeDetail => ({
    ...base,
    scope: TradeScopeEnum.EXCHANGE,
    commission: num(dto.commission),
    splitRates: {
      r1: num(dto.splitRates?.r1, DEFAULT_SPLIT_R1_PERCENT),
      r2: num(dto.splitRates?.r2, DEFAULT_SPLIT_R2_PERCENT)
    },
    recipients: (dto.recipients ?? []).map(mapRecipient)
  }),
  [TradeScopeEnum.BRANCH]: (dto, base): BranchTradeDetail => ({
    ...base,
    scope: TradeScopeEnum.BRANCH,
    branchAmount: num(dto.branchAmount),
    traderRate: num(dto.traderRate, DEFAULT_TRADER_RATE_PERCENT),
    recipients: (dto.recipients ?? []).map(mapRecipient)
  }),
  [TradeScopeEnum.OWN]: (dto, base): OwnTradeDetail => ({
    ...base,
    scope: TradeScopeEnum.OWN,
    rebate: num(dto.rebate),
    rebateClawback: num(dto.rebateClawback),
    balanceAfterClawback: num(dto.balanceAfterClawback)
  })
};

/** Pure DTO -> domain mapping; the scope comes from the payload, else from the viewer persona. */
export function mapTradeDto(dto: TradeDto, persona: ViewPersona): TradeView {
  const scope = dto.scope || SCOPE_BY_PERSONA.get(persona) || FALLBACK_TRADE_SCOPE;
  return SCOPE_MAPPERS[scope](dto, mapBase(dto));
}
