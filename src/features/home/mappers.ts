import type { ZAvatarTone } from '@/components/zentrix/primitives';
import { BackendTradeTypeEnum, HOME_DEFAULT_CURRENCY, HOME_PAYOUT_NETWORK } from './constants';
import type {
  ActionItemDto,
  CommissionSplitDto,
  CommissionSummaryDto,
  OverviewMetricsDto,
  SplitPartDto,
  TopAgentDto,
  TopTraderDto,
  TradeListItemDto,
  WalletBalanceDto
} from './dto';
import type {
  ActionItem,
  ClawbackReason,
  CommissionSplit,
  CommissionSummary,
  F1BranchSplit,
  HomeGreeting,
  NegativeBalance,
  RecentTrade,
  TopAgent,
  TopTrader,
  WalletSummary,
  Weekday
} from './types';
import { RecentTradeStatusEnum } from './types';

const WEEKDAYS: Weekday[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

export function toNumber(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(num) ? num : 0;
}

function toNullableNumber(value: unknown): number | null {
  if (value === undefined || value === null || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function buildGreeting(now: Date = new Date()): HomeGreeting {
  const month = now.getMonth() + 1;
  return {
    name: '',
    weekday: WEEKDAYS[now.getDay()],
    date: `${pad(now.getDate())}/${pad(month)}`,
    month,
    previousMonth: month === 1 ? 12 : month - 1
  };
}

export function emptyCommission(currency = HOME_DEFAULT_CURRENCY): CommissionSummary {
  return {
    total: 0,
    currency,
    changePct: 0,
    today: 0,
    avgPerDay: 0,
    points: []
  };
}

export function mapCommission(dto?: CommissionSummaryDto | null): CommissionSummary {
  if (!dto) return emptyCommission();
  return {
    total: toNumber(dto.total),
    currency: dto.currency || HOME_DEFAULT_CURRENCY,
    changePct: toNumber(dto.changePct),
    today: toNumber(dto.today),
    avgPerDay: toNumber(dto.avgPerDay),
    chartMax: dto.chartMax === undefined ? undefined : toNumber(dto.chartMax),
    points: (dto.points ?? []).map((p) => ({
      date: p.date,
      weekday: (WEEKDAYS.includes(p.weekday as Weekday) ? p.weekday : 'mon') as Weekday,
      value: toNumber(p.value),
      previousDate: p.previousDate,
      previousValue: toNumber(p.previousValue),
      isToday: Boolean(p.isToday)
    }))
  };
}

export function mapWallet(
  metrics: OverviewMetricsDto | undefined,
  balance: WalletBalanceDto | null
): WalletSummary {
  return {
    balance: toNumber(balance?.available_balance ?? metrics?.availableBalance),
    currency: balance?.currency || HOME_DEFAULT_CURRENCY,
    network: HOME_PAYOUT_NETWORK,
    processing: toNumber(balance?.pending_balance),
    withdrawnTotal: toNumber(balance?.total_withdrawn)
  };
}

export function mapMetricChanges(metrics?: OverviewMetricsDto) {
  return {
    volumeLots: toNumber(metrics?.totalVolume),
    volumeChangePct: toNullableNumber(metrics?.totalVolumeChangePercent),
    f1Count: toNumber(metrics?.f1MembersCount),
    f2Count: toNumber(metrics?.f2MembersCount)
  };
}

const toTone = (tone: number) => (tone > 0 ? tone : 1) as ZAvatarTone;

export function mapTopAgents(items?: TopAgentDto[]): TopAgent[] {
  return (items ?? []).map((a) => ({
    id: a.id,
    name: a.name,
    initials: a.initials,
    tone: toTone(a.tone),
    r1Rate: toNumber(a.r1Rate),
    lots: toNumber(a.lots),
    keepAmount: toNumber(a.keepAmount)
  }));
}

export function mapTopTraders(items?: TopTraderDto[]): TopTrader[] {
  return (items ?? []).map((t) => ({
    id: t.id,
    name: t.name,
    initials: t.initials,
    tone: toTone(t.tone),
    lots: toNumber(t.lots),
    traderAmount: toNumber(t.traderAmount),
    keepAmount: toNumber(t.keepAmount),
    isNew: Boolean(t.isNew)
  }));
}

const mapPart = (part?: SplitPartDto) => ({
  count: toNumber(part?.count),
  amount: toNumber(part?.amount),
  pct: toNumber(part?.pct)
});

export function mapSplitF0(dto?: CommissionSplitDto | null): CommissionSplit {
  const you = mapPart(dto?.you);
  return {
    total: toNumber(dto?.total),
    currency: dto?.currency || HOME_DEFAULT_CURRENCY,
    sampleTicket: dto?.sampleTicket ?? '',
    you: { amount: you.amount, pct: you.pct },
    f1: mapPart(dto?.f1),
    f2: mapPart(dto?.f2)
  };
}

export function mapSplitF1(dto?: CommissionSplitDto | null): F1BranchSplit {
  const you = mapPart(dto?.you);
  return {
    total: toNumber(dto?.total),
    currency: dto?.currency || HOME_DEFAULT_CURRENCY,
    sampleTicket: dto?.sampleTicket ?? '',
    r2Rate: toNumber(dto?.r2Rate),
    you: { amount: you.amount, pct: you.pct },
    traders: mapPart(dto?.traders)
  };
}

type ActionBuilder = (dto: ActionItemDto) => ActionItem;

const ACTION_BUILDERS: Record<string, ActionBuilder> = {
  unlinked: (a) => ({
    id: a.id,
    kind: 'unlinked',
    count: toNumber(a.count),
    keepPct: toNumber(a.keepPct)
  }),
  idleTraders: (a) => ({
    id: a.id,
    kind: 'idleTraders',
    count: toNumber(a.count)
  }),
  invite: (a) => ({
    id: a.id,
    kind: 'invite',
    code: a.code ?? '',
    linkedThisMonth: toNumber(a.linkedThisMonth)
  }),
  clawback: (a) => ({
    id: a.id,
    kind: 'clawback',
    amount: toNumber(a.amount),
    currency: a.currency || HOME_DEFAULT_CURRENCY,
    ticket: a.ticket ?? '',
    reason: (a.reason ?? 'scalping') as ClawbackReason
  }),
  withdrawal: (a) => ({
    id: a.id,
    kind: 'withdrawal',
    amount: toNumber(a.amount),
    asset: a.asset ?? 'USDT',
    confirmations: toNumber(a.confirmations),
    requiredConfirmations: toNumber(a.requiredConfirmations)
  })
};

export function mapActions(items?: ActionItemDto[]): ActionItem[] {
  return (items ?? []).flatMap((a) => {
    const build = ACTION_BUILDERS[a.kind];
    return build ? [build(a)] : [];
  });
}

export function findInviteAction(items: ActionItem[]) {
  return items.find((a): a is Extract<ActionItem, { kind: 'invite' }> => a.kind === 'invite');
}

function formatCloseTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const isClawback = (t: TradeListItemDto) => t.type === BackendTradeTypeEnum.CLAWBACK;

export function mapRecentTrades(items?: TradeListItemDto[]): RecentTrade[] {
  return (items ?? []).map((t) => {
    const clawback = isClawback(t);
    return {
      id: `${t.type}-${t.ticket}`,
      ticket: t.ticket,
      account: t.tradingAccountNumber,
      symbol: clawback ? undefined : t.symbol,
      lots: clawback ? undefined : toNumber(t.lots),
      closedAt: formatCloseTime(t.closeTime),
      rebate: toNumber(t.rebateUsd),
      status: clawback ? RecentTradeStatusEnum.CLAWBACK : RecentTradeStatusEnum.RECEIVED,
      detailTicket: t.ticket
    };
  });
}

// Negative balance comes only from clawbacks (user-spec §4.5)
export function deriveNegativeBalance(
  wallet: WalletSummary,
  trades?: TradeListItemDto[]
): NegativeBalance | null {
  if (wallet.balance >= 0) return null;
  const latestClawback = (trades ?? []).find(isClawback);
  return {
    amount: wallet.balance,
    currency: wallet.currency,
    ticket: latestClawback?.ticket
  };
}

export function sumLotsInMonth(items: TradeListItemDto[] | undefined, now: Date = new Date()) {
  return (items ?? [])
    .filter((t) => {
      if (isClawback(t)) return false;
      const d = new Date(t.closeTime);
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    })
    .reduce((sum, t) => sum + toNumber(t.lots), 0);
}
