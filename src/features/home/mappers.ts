import type { ZAvatarTone } from '@/components/zentrix/primitives';
import {
  CENTS_FACTOR,
  DEFAULT_AVATAR_TONE,
  DEFAULT_CURRENCY,
  DEFAULT_R1_RATE_PCT
} from './constants';
import { ActionKind, type Weekday } from './enums';
import type {
  CommissionDto,
  MetricsDto,
  OverviewDto,
  SplitDto,
  TopAgentDto,
  TopTraderDto
} from './schema';
import type { ActionItem, CommissionPoint, CommissionSummary, TopAgent, TopTrader } from './types';

type LooseNumber = number | string | undefined;

const ACTION_KINDS: ReadonlySet<string> = new Set(Object.values(ActionKind));

/** Coerces a backend numeric to a finite number; anything falsy or NaN becomes 0. */
export const toNumber = (value: LooseNumber): number => Number(value) || 0;

export const roundToCents = (value: number): number =>
  Math.round(value * CENTS_FACTOR) / CENTS_FACTOR;

/** Count fields are trusted only when the backend sends a real number. */
export const toCount = (value: number | undefined): number =>
  typeof value === 'number' ? value : 0;

/** Metrics live under `metrics` or at the top level of the payload. */
export function selectMetrics(dto: OverviewDto): MetricsDto {
  return dto.metrics ?? dto;
}

function mapCommissionPoint(point: NonNullable<CommissionDto['points']>[number]): CommissionPoint {
  return {
    date: point.date ?? '',
    weekday: point.weekday as Weekday,
    value: toNumber(point.value),
    previousDate: point.previousDate ?? '',
    previousValue: toNumber(point.previousValue),
    isToday: Boolean(point.isToday)
  };
}

export function mapCommission(dto: CommissionDto | undefined): CommissionSummary | undefined {
  if (!dto) return undefined;
  return {
    total: toNumber(dto.total),
    currency: dto.currency || DEFAULT_CURRENCY,
    changePct: toNumber(dto.changePct),
    today: toNumber(dto.today),
    avgPerDay: toNumber(dto.avgPerDay),
    chartMax: dto.chartMax ? Number(dto.chartMax) : undefined,
    points: (dto.points ?? []).map(mapCommissionPoint)
  };
}

function isActionItem(value: unknown): value is ActionItem {
  if (typeof value !== 'object' || value === null || !('kind' in value)) return false;
  return typeof value.kind === 'string' && ACTION_KINDS.has(value.kind);
}

export function mapActions(actions: unknown[] | undefined): ActionItem[] {
  return (actions ?? []).filter(isActionItem);
}

const toTone = (tone: LooseNumber): ZAvatarTone =>
  (Number(tone) || DEFAULT_AVATAR_TONE) as ZAvatarTone;

export function mapTopAgents(agents: TopAgentDto[] | undefined): TopAgent[] {
  return (agents ?? []).map((agent) => ({
    id: agent.id ?? '',
    name: agent.name ?? '',
    initials: agent.initials ?? '',
    tone: toTone(agent.tone),
    r1Rate: toNumber(agent.r1Rate) || DEFAULT_R1_RATE_PCT,
    lots: toNumber(agent.lots),
    keepAmount: toNumber(agent.keepAmount)
  }));
}

export function mapTopTraders(traders: TopTraderDto[] | undefined): TopTrader[] {
  return (traders ?? []).map((trader) => ({
    id: trader.id ?? '',
    name: trader.name ?? '',
    initials: trader.initials ?? '',
    tone: toTone(trader.tone),
    lots: toNumber(trader.lots),
    traderAmount: toNumber(trader.traderAmount),
    keepAmount: toNumber(trader.keepAmount),
    isNew: Boolean(trader.isNew)
  }));
}

export interface SplitPart {
  count: number;
  amount: number;
  pct: number;
}

export function mapSplitPart(part: SplitDto['you']): SplitPart {
  return {
    count: toNumber(part?.count),
    amount: toNumber(part?.amount),
    pct: toNumber(part?.pct)
  };
}
