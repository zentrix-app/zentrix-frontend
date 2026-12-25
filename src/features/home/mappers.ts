import type { ZAvatarTone } from '@/components/zentrix/primitives';
import { DEFAULT_ACTION_ASSET, DEFAULT_AVATAR_TONE, DEFAULT_CURRENCY } from './constants';
import { ActionKind, Weekday } from './enums';
import type {
  CommissionDto,
  MetricsDto,
  OverviewDto,
  SplitDto,
  TopAgentDto,
  TopTraderDto
} from './schema';
import type {
  ActionItem,
  CommissionPoint,
  CommissionSummary,
  HomeGreeting,
  TopAgent,
  TopTrader
} from './types';

type LooseNumber = number | string | null | undefined;

// Indexed by Date#getDay(), so Sunday comes first
const WEEKDAYS: readonly Weekday[] = [
  Weekday.SUN,
  Weekday.MON,
  Weekday.TUE,
  Weekday.WED,
  Weekday.THU,
  Weekday.FRI,
  Weekday.SAT
];
const WEEKDAY_SET: ReadonlySet<string> = new Set(WEEKDAYS);

/** Coerces a backend numeric to a finite number; anything else becomes 0. */
export const toNumber = (value: LooseNumber): number => Number(value) || 0;

/** Null when the backend omits the field, so the UI can show "no data" instead of 0. */
export function toNullableNumber(value: LooseNumber): number | null {
  if (value === undefined || value === null || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

/** Count fields are trusted only when the backend sends a real number. */
export const toCount = (value: number | undefined): number =>
  typeof value === 'number' ? value : 0;

/** Metrics live under `metrics` or at the top level of the payload. */
export function selectMetrics(dto: OverviewDto): MetricsDto {
  return dto.metrics ?? dto;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function buildGreeting(now: Date = new Date(), name = ''): HomeGreeting {
  const month = now.getMonth() + 1;
  return {
    name,
    weekday: WEEKDAYS[now.getDay()],
    date: `${pad(now.getDate())}/${pad(month)}`,
    month,
    previousMonth: month === 1 ? 12 : month - 1
  };
}

function emptyCommission(currency = DEFAULT_CURRENCY): CommissionSummary {
  return { total: 0, currency, changePct: null, today: 0, avgPerDay: 0, points: [] };
}

function mapCommissionPoint(point: NonNullable<CommissionDto['points']>[number]): CommissionPoint {
  return {
    date: point.date ?? '',
    weekday: WEEKDAY_SET.has(point.weekday ?? '') ? (point.weekday as Weekday) : Weekday.MON,
    value: toNumber(point.value),
    previousDate: point.previousDate ?? '',
    previousValue: toNumber(point.previousValue),
    isToday: Boolean(point.isToday)
  };
}

export function mapCommission(dto: CommissionDto | undefined): CommissionSummary {
  if (!dto) return emptyCommission();
  const points = (dto.points ?? []).map(mapCommissionPoint);
  // The backend sends 100% when the previous period is empty; there is nothing to compare with
  const comparable = points.some((point) => point.previousValue !== 0);
  return {
    total: toNumber(dto.total),
    currency: dto.currency || DEFAULT_CURRENCY,
    changePct: comparable ? toNullableNumber(dto.changePct) : null,
    today: toNumber(dto.today),
    avgPerDay: toNumber(dto.avgPerDay),
    chartMax: dto.chartMax ? Number(dto.chartMax) : undefined,
    points
  };
}

type ActionRecord = Record<string, unknown>;
const num = (a: ActionRecord, key: string) => toNumber(a[key] as LooseNumber);
const str = (a: ActionRecord, key: string, fallback = '') =>
  typeof a[key] === 'string' ? (a[key] as string) : fallback;

// Builders coerce the loose action payload into the typed union
const ACTION_BUILDERS: Record<ActionKind, (a: ActionRecord) => ActionItem> = {
  [ActionKind.UNLINKED]: (a) => ({
    id: str(a, 'id'),
    kind: 'unlinked',
    count: num(a, 'count'),
    keepPct: num(a, 'keepPct')
  }),
  [ActionKind.IDLE_TRADERS]: (a) => ({
    id: str(a, 'id'),
    kind: 'idleTraders',
    count: num(a, 'count')
  }),
  [ActionKind.INVITE]: (a) => ({
    id: str(a, 'id'),
    kind: 'invite',
    code: str(a, 'code'),
    linkedThisMonth: toNullableNumber(a.linkedThisMonth as LooseNumber)
  }),
  [ActionKind.CLAWBACK]: (a) => ({
    id: str(a, 'id'),
    kind: 'clawback',
    amount: num(a, 'amount'),
    currency: str(a, 'currency', DEFAULT_CURRENCY),
    ticket: str(a, 'ticket')
  }),
  [ActionKind.WITHDRAWAL]: (a) => ({
    id: str(a, 'id'),
    kind: 'withdrawal',
    amount: num(a, 'amount'),
    asset: str(a, 'asset', DEFAULT_ACTION_ASSET),
    confirmations: num(a, 'confirmations'),
    requiredConfirmations: num(a, 'requiredConfirmations')
  })
};

const isActionRecord = (value: unknown): value is ActionRecord =>
  typeof value === 'object' && value !== null && typeof (value as ActionRecord).kind === 'string';

export function mapActions(actions: unknown[] | undefined): ActionItem[] {
  return (actions ?? []).flatMap((value) => {
    if (!isActionRecord(value)) return [];
    const build = ACTION_BUILDERS[value.kind as ActionKind];
    return build ? [build(value)] : [];
  });
}

const toTone = (tone: LooseNumber): ZAvatarTone =>
  (Number(tone) || DEFAULT_AVATAR_TONE) as ZAvatarTone;

export function mapTopAgents(agents: TopAgentDto[] | undefined): TopAgent[] {
  return (agents ?? []).map((agent) => ({
    id: agent.id ?? '',
    name: agent.name ?? '',
    initials: agent.initials ?? '',
    tone: toTone(agent.tone),
    // Null means no R1 deal yet; never invent a rate
    r1Rate: toNullableNumber(agent.r1Rate),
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
