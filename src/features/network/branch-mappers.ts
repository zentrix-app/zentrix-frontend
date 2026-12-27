import {
  EarningsGroupKind,
  type EarningsSummary,
  type MyRates
} from '@/features/trades/earnings-types';
import type { OverviewDto } from './overview-schema';
import { BRANCH_TRADER_AVATAR_TONE, R2_PRESETS } from './constants';
import {
  byLotsDesc,
  getInitials,
  mapHistoryEntry,
  orMissing,
  sumMetrics,
  toMetric,
  withActiveDealFallback
} from './mappers';
import type { AgreementHistoryItemDto, DownlineTreeDto, TreeNodeDto } from './schema';
import { mapFlow } from './split';
import { NetworkRole, type BranchOverview, type BranchStats, type BranchTrader } from './types';

/** What the F1 kept from each trader, by trader id. */
export type KeptByTrader = ReadonlyMap<string, number | null>;

export interface BranchOverviewInput {
  tree: DownlineTreeDto;
  history: AgreementHistoryItemDto[];
  // Null when no R2 deal exists yet
  r2: number | null;
  r2Since?: string | null;
  keptByTrader: KeptByTrader;
  /** All-time summary; null when the backend has none. */
  earnings: EarningsSummary | null;
  /** Null when the backend has no such endpoint, which is not the same as having no deal. */
  myRates: MyRates | null;
}

export function mapKeptByTrader(overview: OverviewDto | null): KeptByTrader {
  return new Map(
    (overview?.topTraders ?? []).map((trader) => [trader.id ?? '', toMetric(trader.keepAmount)])
  );
}

function mapReceivedRate(
  myRates: MyRates | null,
  viewer: DownlineTreeDto['viewer']
): number | null | undefined {
  if (myRates) return myRates.received?.rate ?? null;
  return viewer?.received_rate === undefined ? undefined : toMetric(viewer.received_rate);
}

const cents = (value: number): number => Math.round(value * 100) / 100 || 0;

type BranchTotals = Pick<BranchStats, 'branchReceived' | 'youKeep' | 'own' | 'former'>;

/** Null when the summary or the split of one trader is missing: the rest could not be explained. */
function mapTotals(earnings: EarningsSummary | null, traders: BranchTrader[]): BranchTotals | null {
  if (!earnings) return null;
  let branch = 0;
  let own = 0;
  for (const group of earnings.groups) {
    branch += group.branch;
    if (group.kind === EarningsGroupKind.OWN) own += group.branch;
  }
  let listed = 0;
  for (const { flow } of traders) {
    if (!flow) return null;
    listed += flow.branch;
  }
  const total = cents(branch);
  const former = cents(total - cents(own) - listed);
  return {
    branchReceived: total,
    youKeep: cents(earnings.mine.net),
    own: cents(own),
    // Each row is rounded on its own, so a cent per row is no missing trade
    former: Math.abs(former) > traders.length * 0.01 ? former : 0
  };
}

function mapBranchTrader(
  node: TreeNodeDto,
  index: number,
  keptByTrader: KeptByTrader
): BranchTrader {
  const name = node.user_name || `Trader ${index + 1}`;
  const flow = mapFlow(node.flow, NetworkRole.F1);
  const traderReceived = flow ? flow.trader : toMetric(node.total_commission);
  const youKeep = flow ? flow.mine : (keptByTrader.get(node.id) ?? null);
  return {
    id: node.id,
    name,
    initials: getInitials(name),
    tone: BRANCH_TRADER_AVATAR_TONE,
    lots: toMetric(node.total_lots),
    branchReceived: flow ? flow.branch : sumMetrics([traderReceived, youKeep]),
    traderReceived,
    youKeep,
    flow,
    signedIn: node.signed_in !== false,
    email: orMissing(node.user_email),
    account: orMissing(node.account_number)
  };
}

export function mapBranchOverview({
  tree,
  history,
  r2,
  r2Since,
  keptByTrader,
  earnings,
  myRates
}: BranchOverviewInput): BranchOverview {
  const viewer = tree.viewer;
  const traders = (tree.downlines ?? [])
    .map((node, index) => mapBranchTrader(node, index, keptByTrader))
    .toSorted(byLotsDesc);
  const youKeep = toMetric(viewer?.total_commission);
  const totals = mapTotals(earnings, traders) ?? {
    youKeep,
    branchReceived: sumMetrics([youKeep, ...traders.map((trader) => trader.traderReceived)]),
    own: 0,
    former: 0
  };

  return {
    stats: {
      traders: traders.length,
      activeTraders: traders.filter((trader) => (trader.lots ?? 0) > 0).length,
      ...totals
    },
    traders,
    receivedRate: mapReceivedRate(myRates, viewer),
    r2,
    draftR2: r2,
    r2Presets: [...R2_PRESETS],
    history: withActiveDealFallback(history.map(mapHistoryEntry), r2, r2Since)
  };
}
