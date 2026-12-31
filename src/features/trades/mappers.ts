import type { ViewPersona } from '@/lib/view-persona';
import {
  DEFAULT_TRADE_CURRENCY,
  DEFAULT_TRADE_STATUS,
  FALLBACK_TRADE_SCOPE,
  NO_ACCOUNT_PLACEHOLDER,
  SCOPE_BY_PERSONA
} from './constants';
import type { TradeClawbackDto, TradeDto, TradeListItemDto, TradeRecipientDto } from './schema';
import {
  TradeMemberTierEnum,
  TradeScope,
  TradeStatus,
  ZeroReason,
  type AvatarTone,
  type BranchTradeDetail,
  type OwnShare,
  type OwnTradeDetail,
  type TradeClawback,
  type TradeDetail,
  type TradeListItem,
  type TradeRecipient,
  type TradeView
} from './types';

const ROLE_TO_TIER_MAP: ReadonlyMap<string, TradeMemberTierEnum> = new Map([
  ['SELF', TradeMemberTierEnum.SELF],
  ['OWN', TradeMemberTierEnum.SELF],
  ['F0', TradeMemberTierEnum.SELF],
  ['F1', TradeMemberTierEnum.F1],
  ['AGENT', TradeMemberTierEnum.F1],
  ['F2', TradeMemberTierEnum.F2],
  ['TRADER', TradeMemberTierEnum.F2],
  ['UNLINKED', TradeMemberTierEnum.UNLINKED]
]);

function normalizeMemberTier(raw?: string | null): TradeMemberTierEnum | undefined {
  if (!raw) return undefined;
  return ROLE_TO_TIER_MAP.get(raw.trim().toUpperCase());
}

function firstNonEmpty(...values: Array<string | null | undefined>): string | undefined {
  for (const val of values) {
    const trimmed = val?.trim();
    if (trimmed) return trimmed;
  }
  return undefined;
}

type LooseNumber = number | string | null | undefined;

/** Number() coercion where NaN and 0 fall back to the default (matches the legacy `|| default`). */
function num(value: LooseNumber, fallback = 0): number {
  return Number(value) || fallback;
}

/** Rates stay null when absent or non-numeric; no deal is ever invented. */
function rate(value: LooseNumber): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

const HTTP_PROTOCOLS: ReadonlySet<string> = new Set(['http:', 'https:']);

function httpUrlOrNull(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    return HTTP_PROTOCOLS.has(new URL(value).protocol) ? value : null;
  } catch {
    return null;
  }
}

function mapClawback(dto: TradeClawbackDto | null | undefined): TradeClawback | null {
  if (!dto) return null;
  return {
    ratePercent: num(dto.ratePercent),
    amount: num(dto.amount),
    reason: dto.reason ?? null,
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

function mapOwnShare({ mine }: Pick<TradeDto, 'mine'>): { mine?: OwnShare } {
  if (!mine) return {};
  const { amount, recalled, net, state, zeroReason, releasedAt } = mine;
  return {
    mine: {
      amount,
      recalled,
      net,
      state,
      ...(zeroReason ? { zeroReason } : {}),
      ...(releasedAt ? { releasedAt } : {})
    }
  };
}

function mapBase(dto: TradeDto) {
  return {
    ticket: dto.ticket,
    symbol: dto.symbol,
    volume: num(dto.volume),
    mt5Account: dto.mt5Account || NO_ACCOUNT_PLACEHOLDER,
    broker: dto.broker || NO_ACCOUNT_PLACEHOLDER,
    brokerUrl: httpUrlOrNull(dto.brokerUrl),
    currency: dto.currency || DEFAULT_TRADE_CURRENCY,
    status:
      dto.mine?.zeroReason === ZeroReason.WAITING
        ? TradeStatus.WAITING
        : dto.status || DEFAULT_TRADE_STATUS,
    closedAt: dto.closedAt,
    statementAt: dto.statementAt,
    clawback: mapClawback(dto.clawback),
    ...mapOwnShare(dto)
  };
}

type BaseFields = ReturnType<typeof mapBase>;

const SCOPE_MAPPERS: Record<TradeScope, (dto: TradeDto, base: BaseFields) => TradeView> = {
  [TradeScope.EXCHANGE]: (dto, base): TradeDetail => ({
    ...base,
    scope: TradeScope.EXCHANGE,
    commission: num(dto.commission),
    splitRates: {
      r1: rate(dto.splitRates?.r1),
      r2: rate(dto.splitRates?.r2)
    },
    recipients: (dto.recipients ?? []).map(mapRecipient)
  }),
  [TradeScope.BRANCH]: (dto, base): BranchTradeDetail => ({
    ...base,
    scope: TradeScope.BRANCH,
    payout: dto.split?.total,
    branchAmount: num(dto.branchAmount),
    traderRate: rate(dto.traderRate),
    recipients: (dto.recipients ?? []).map(mapRecipient)
  }),
  [TradeScope.OWN]: (dto, base): OwnTradeDetail => ({
    ...base,
    scope: TradeScope.OWN,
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

export function mapTradeListItem(dto: TradeListItemDto): TradeListItem {
  const item: TradeListItem = {
    ticket: dto.ticket,
    symbol: dto.symbol || NO_ACCOUNT_PLACEHOLDER,
    lots: num(dto.lots),
    type: dto.type || 'TRADE',
    rebateUsd: num(dto.rebateUsd),
    status: dto.status || DEFAULT_TRADE_STATUS,
    closeTime: dto.closeTime || '',
    tradingAccountNumber: dto.tradingAccountNumber || NO_ACCOUNT_PLACEHOLDER,
    ...mapOwnShare(dto)
  };

  const traderId = firstNonEmpty(dto.traderId, dto.trader_id, dto.tenant_user_id);
  const traderName = firstNonEmpty(dto.traderName, dto.trader_name);
  const traderTier = normalizeMemberTier(firstNonEmpty(dto.traderRole, dto.trader_role));
  const agentId = firstNonEmpty(dto.agentId, dto.agent_id);
  const agentName = firstNonEmpty(dto.agentName, dto.agent_name);

  if (traderId) item.traderId = traderId;
  if (traderName) item.traderName = traderName;
  if (traderTier) item.traderTier = traderTier;
  if (agentId) item.agentId = agentId;
  if (agentName) item.agentName = agentName;

  return item;
}
