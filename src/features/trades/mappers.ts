import { ACTIVE_TENANT } from '@/config/tenant';
import { PersonaTier, type ViewPersona } from '@/lib/view-persona';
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
  ZeroReason,
  type BranchTradeDetail,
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

function mapClawback(dto: TradeClawbackDto | null | undefined): TradeClawback | null {
  if (!dto) return null;
  return {
    reason: dto.reason ?? null,
    at: dto.at
  };
}

function mapRecipient(dto: TradeRecipientDto): TradeRecipient {
  return {
    id: dto.id,
    name: dto.name,
    level: dto.level,
    role: dto.role,
    sharePercent: num(dto.sharePercent),
    original: num(dto.original),
    clawback: num(dto.clawback)
  };
}

// An F2 is never told whose rate is missing
const F2_ZERO_REASON: ReadonlyMap<ZeroReason, ZeroReason> = new Map([
  [ZeroReason.NO_DEAL_R1, ZeroReason.NO_REBATE],
  [ZeroReason.NO_DEAL_R2, ZeroReason.NO_REBATE],
  [ZeroReason.ZERO_RATE, ZeroReason.NO_REBATE]
]);
const SPLIT_VIEWERS: ReadonlySet<PersonaTier> = new Set([PersonaTier.F0, PersonaTier.F1]);

function mapOwnShare({
  viewerRole,
  mine,
  split,
  perLot
}: Pick<TradeDto, 'viewerRole' | 'mine' | 'split' | 'perLot'>) {
  if (!mine || !viewerRole) return {};
  const isTrader = viewerRole === PersonaTier.F2;
  const reason = mine.zeroReason ?? null;
  return {
    viewerRole,
    mine: {
      amount: mine.amount,
      recalled: mine.recalled,
      net: mine.net,
      state: mine.state,
      zeroReason: (isTrader && reason && F2_ZERO_REASON.get(reason)) || reason,
      releasedAt: mine.releasedAt ?? null
    },
    ...(split && SPLIT_VIEWERS.has(viewerRole)
      ? {
          split: {
            total: split.total,
            r1: split.r1 ?? null,
            branch: split.branch,
            r2: split.r2 ?? null,
            agent: split.agent ?? 0,
            trader: split.trader ?? 0,
            master: split.master ?? null
          }
        }
      : {}),
    ...(isTrader ? { perLot: perLot ?? null } : {})
  };
}

function mapBase(dto: TradeDto) {
  return {
    ticket: dto.ticket,
    symbol: dto.symbol,
    volume: num(dto.volume),
    mt5Account: dto.mt5Account || NO_ACCOUNT_PLACEHOLDER,
    broker: dto.broker || ACTIVE_TENANT.name,
    currency: dto.currency || DEFAULT_TRADE_CURRENCY,
    status: dto.status || DEFAULT_TRADE_STATUS,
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
    recipients: (dto.recipients ?? []).map(mapRecipient)
  }),
  [TradeScope.BRANCH]: (dto, base): BranchTradeDetail => ({
    ...base,
    scope: TradeScope.BRANCH,
    branchAmount: num(dto.branchAmount),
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
