import {
  DEFAULT_CURRENCY,
  DEFAULT_R2_RATE_PCT,
  DEFAULT_SAMPLE_TICKET,
  F0_SPLIT_PCT,
  PERCENT_TOTAL
} from './constants';
import {
  createEmptyF1Overview,
  createEmptyF2Overview,
  createEmptyF2UnlinkedOverview,
  createEmptyHomeOverview
} from './defaults';
import {
  mapActions,
  mapCommission,
  mapSplitPart,
  mapTopAgents,
  mapTopTraders,
  roundToCents,
  selectMetrics,
  toCount,
  toNumber
} from './mappers';
import type { BalancesDto, OverviewDto } from './schema';
import type {
  CommissionSplit,
  CommissionSummary,
  F1BranchSplit,
  F1HomeOverview,
  F2HomeOverview,
  F2UnlinkedHomeOverview,
  HomeOverview
} from './types';

type EmptyBase = { greeting: { name: string } };

const greetingName = <T extends EmptyBase>(empty: T, dto: OverviewDto): string =>
  dto.userName || empty.greeting.name;

function resolveCommission(dto: OverviewDto, fallback: CommissionSummary): CommissionSummary {
  return (
    mapCommission(dto.commission) ?? {
      ...fallback,
      total: toNumber(selectMetrics(dto).actualProfit)
    }
  );
}

function resolveTotalProfit(dto: OverviewDto, commission: CommissionSummary): number {
  return toNumber(selectMetrics(dto).actualProfit) || commission.total || 0;
}

function buildF0Split(
  dto: OverviewDto,
  commission: CommissionSummary,
  fallback: CommissionSplit
): CommissionSplit {
  const m = selectMetrics(dto);
  const split = dto.split;
  const currency = commission.currency || DEFAULT_CURRENCY;
  if (split) {
    return {
      total: toNumber(split.total),
      currency: split.currency ?? currency,
      sampleTicket: split.sampleTicket ?? '',
      you: { amount: mapSplitPart(split.you).amount, pct: mapSplitPart(split.you).pct },
      f1: mapSplitPart(split.f1),
      f2: mapSplitPart(split.f2)
    };
  }

  const totalProfit = resolveTotalProfit(dto, commission);
  if (totalProfit <= 0) return fallback;

  const share = (pct: number): number => roundToCents((totalProfit * pct) / PERCENT_TOTAL);
  return {
    total: totalProfit,
    currency,
    sampleTicket: dto.sampleTicket || DEFAULT_SAMPLE_TICKET,
    you: { amount: share(F0_SPLIT_PCT.YOU), pct: F0_SPLIT_PCT.YOU },
    f1: { count: toCount(m.f1MembersCount), amount: share(F0_SPLIT_PCT.F1), pct: F0_SPLIT_PCT.F1 },
    f2: { count: toCount(m.f2MembersCount), amount: share(F0_SPLIT_PCT.F2), pct: F0_SPLIT_PCT.F2 }
  };
}

function buildF1Split(
  dto: OverviewDto,
  commission: CommissionSummary,
  fallback: F1BranchSplit
): F1BranchSplit {
  const m = selectMetrics(dto);
  const split = dto.split;
  const currency = commission.currency || DEFAULT_CURRENCY;
  const r2Rate = Number(split?.r2Rate ?? DEFAULT_R2_RATE_PCT);
  if (split) {
    return {
      total: toNumber(split.total),
      currency: split.currency ?? currency,
      sampleTicket: split.sampleTicket ?? '',
      r2Rate,
      you: { amount: mapSplitPart(split.you).amount, pct: mapSplitPart(split.you).pct },
      traders: mapSplitPart(split.traders)
    };
  }

  const totalProfit = resolveTotalProfit(dto, commission);
  if (totalProfit <= 0) return fallback;

  const youPct = PERCENT_TOTAL - r2Rate;
  const branchTotal = roundToCents(totalProfit / (youPct / PERCENT_TOTAL));
  return {
    total: branchTotal || totalProfit,
    currency,
    sampleTicket: dto.sampleTicket || DEFAULT_SAMPLE_TICKET,
    r2Rate,
    you: { amount: totalProfit, pct: youPct },
    traders: {
      count: toCount(m.f2MembersCount),
      amount: roundToCents(branchTotal - totalProfit),
      pct: r2Rate
    }
  };
}

function buildWallet<T extends { balance: number; withdrawnTotal: number }>(
  wallet: T,
  dto: OverviewDto
): T {
  const m = selectMetrics(dto);
  return {
    ...wallet,
    balance: toNumber(m.availableBalance),
    withdrawnTotal: toNumber(m.totalWithdrawn)
  };
}

export function mapF0Overview(dto: OverviewDto | null, name: string): HomeOverview {
  const empty = createEmptyHomeOverview(name);
  if (!dto) return empty;

  const m = selectMetrics(dto);
  const commission = resolveCommission(dto, empty.commission);
  return {
    ...empty,
    greeting: { ...empty.greeting, name: greetingName(empty, dto) },
    commission,
    wallet: buildWallet(empty.wallet, dto),
    stats: {
      ...empty.stats,
      volumeLots: toNumber(m.totalVolume),
      volumeChangePct: toNumber(m.volumeChangePct),
      paidChangePct: toNumber(m.paidChangePct),
      f1Count: toCount(m.f1MembersCount),
      f2Count: toCount(m.f2MembersCount)
    },
    split: buildF0Split(dto, commission, empty.split),
    topAgents: mapTopAgents(dto.topAgents),
    actions: mapActions(dto.actions)
  };
}

export function mapF1Overview(dto: OverviewDto | null, name: string): F1HomeOverview {
  const empty = createEmptyF1Overview(name);
  if (!dto) return empty;

  const m = selectMetrics(dto);
  const commission = resolveCommission(dto, empty.commission);
  return {
    ...empty,
    greeting: { ...empty.greeting, name: greetingName(empty, dto) },
    commission,
    wallet: buildWallet(empty.wallet, dto),
    stats: {
      ...empty.stats,
      volumeLots: toNumber(m.totalVolume),
      traders: toCount(m.f2MembersCount)
    },
    split: buildF1Split(dto, commission, empty.split),
    topTraders: mapTopTraders(dto.topTraders),
    actions: mapActions(dto.actions)
  };
}

export function mapF2Overview(dto: OverviewDto | null, name: string): F2HomeOverview {
  const empty = createEmptyF2Overview(name);
  if (!dto) return empty;

  const commission = mapCommission(dto.commission) ?? empty.rebate;
  return {
    ...empty,
    greeting: { ...empty.greeting, name: greetingName(empty, dto) },
    rebate: { ...commission, received: commission.total, clawedBack: 0 },
    wallet: buildWallet(empty.wallet, dto),
    stats: { ...empty.stats, volumeLots: toNumber(selectMetrics(dto).totalVolume) }
  };
}

export function mapF2UnlinkedOverview(dto: BalancesDto, name: string): F2UnlinkedHomeOverview {
  const empty = createEmptyF2UnlinkedOverview(name);
  return {
    ...empty,
    available: toNumber(dto?.available_balance),
    withdrawnTotal: toNumber(dto?.total_withdrawn),
    volumeLots: 0
  };
}
