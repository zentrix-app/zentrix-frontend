import { DEFAULT_CURRENCY } from './constants';
import {
  buildGreeting,
  mapActions,
  mapCommission,
  mapSplitPart,
  mapTopAgents,
  mapTopTraders,
  selectMetrics,
  toCount,
  toNullableNumber,
  toNumber
} from './mappers';
import type { BalancesDto, MetricsDto, OverviewDto, TradeItemDto } from './schema';
import { deriveNegativeBalance, mapRecentTrades, mapWallet, sumLotsInMonth } from './trade-mappers';
import type {
  CommissionSplit,
  F1BranchSplit,
  F1HomeOverview,
  F2HomeOverview,
  F2UnlinkedHomeOverview,
  HomeOverview
} from './types';

// Only backend values are shown: no invented splits, rates or series
const EMPTY_METRICS: MetricsDto = {};

const metricsOf = (dto: OverviewDto | null): MetricsDto =>
  dto ? selectMetrics(dto) : EMPTY_METRICS;

const greetingOf = (dto: OverviewDto | null) => buildGreeting(new Date(), dto?.userName ?? '');

const volumeChangeOf = (m: MetricsDto) =>
  toNullableNumber(m.totalVolumeChangePercent ?? m.volumeChangePct);

// Without any split amount there is no trade to show as a sample
const sampleTicketOf = (dto: OverviewDto | null) =>
  toNumber(dto?.split?.total) === 0 ? '' : (dto?.split?.sampleTicket ?? '');

function mapF0Split(dto: OverviewDto | null): CommissionSplit {
  const split = dto?.split;
  const you = mapSplitPart(split?.you);
  return {
    total: toNumber(split?.total),
    currency: split?.currency || DEFAULT_CURRENCY,
    sampleTicket: sampleTicketOf(dto),
    you: { amount: you.amount, pct: you.pct },
    f1: mapSplitPart(split?.f1),
    f2: mapSplitPart(split?.f2)
  };
}

function mapF1Split(dto: OverviewDto | null): F1BranchSplit {
  const split = dto?.split;
  const you = mapSplitPart(split?.you);
  return {
    total: toNumber(split?.total),
    currency: split?.currency || DEFAULT_CURRENCY,
    sampleTicket: sampleTicketOf(dto),
    // Null means no R2 deal yet
    r2Rate: toNullableNumber(split?.r2Rate),
    you: { amount: you.amount, pct: you.pct },
    traders: mapSplitPart(split?.traders)
  };
}

export function mapF0Overview(dto: OverviewDto | null, balance: BalancesDto): HomeOverview {
  const m = metricsOf(dto);
  const split = mapF0Split(dto);
  const f1Count = toCount(m.f1MembersCount);
  const f2Count = toCount(m.f2MembersCount);
  return {
    greeting: greetingOf(dto),
    commission: mapCommission(dto?.commission),
    wallet: mapWallet(dto, balance),
    stats: {
      volumeLots: toNumber(m.totalVolume),
      volumeChangePct: volumeChangeOf(m),
      volumeSeries: [],
      paidTotal: split.total,
      paidCurrency: split.currency,
      paidChangePct: toNullableNumber(m.paidChangePct),
      paidSeries: [],
      members: f1Count + f2Count,
      f1Count,
      f2Count,
      membersDelta: null,
      membersSeries: []
    },
    split,
    actions: mapActions(dto?.actions),
    topAgents: mapTopAgents(dto?.topAgents),
    activity: []
  };
}

export function mapF1Overview(dto: OverviewDto | null, balance: BalancesDto): F1HomeOverview {
  const m = metricsOf(dto);
  const split = mapF1Split(dto);
  const actions = mapActions(dto?.actions);
  const invite = actions.find((action) => action.kind === 'invite');
  return {
    greeting: greetingOf(dto),
    commission: mapCommission(dto?.commission),
    wallet: mapWallet(dto, balance),
    stats: {
      volumeLots: toNumber(m.totalVolume),
      volumeChangePct: volumeChangeOf(m),
      volumeSeries: [],
      branchTotal: split.total,
      branchChangePct: null,
      branchSeries: [],
      traders: toCount(m.f2MembersCount),
      tradersActive: null,
      linkedThisMonth: invite?.linkedThisMonth ?? null,
      tradersSeries: []
    },
    split,
    actions,
    topTraders: mapTopTraders(dto?.topTraders),
    activity: []
  };
}

export function mapF2Overview(
  dto: OverviewDto | null,
  balance: BalancesDto,
  trades: TradeItemDto[] | null
): F2HomeOverview {
  const m = metricsOf(dto);
  const wallet = mapWallet(dto, balance);
  return {
    greeting: greetingOf(dto),
    // received/clawedBack stay undefined until the backend reports them
    rebate: mapCommission(dto?.commission),
    wallet,
    negativeBalance: deriveNegativeBalance(wallet, trades),
    stats: {
      volumeLots: toNumber(m.totalVolume),
      volumeChangePct: volumeChangeOf(m),
      volumeSeries: [],
      withdrawnTotal: wallet.withdrawnTotal,
      currency: wallet.currency
    },
    agent: null,
    accounts: null,
    trades: mapRecentTrades(trades)
  };
}

export function mapF2UnlinkedOverview(
  balance: BalancesDto,
  trades: TradeItemDto[] | null
): F2UnlinkedHomeOverview {
  return {
    greeting: buildGreeting(),
    volumeLots: sumLotsInMonth(trades),
    volumeSeries: [],
    // Unlinked traders earn no rebate (user-spec §2)
    rebate: 0,
    available: toNumber(balance?.available_balance),
    withdrawnTotal: toNumber(balance?.total_withdrawn),
    currency: balance?.currency || DEFAULT_CURRENCY
  };
}
