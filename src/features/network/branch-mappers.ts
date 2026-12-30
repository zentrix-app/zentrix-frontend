import type { EarningsSummary } from '@/features/trades/earnings-types';
import type { OverviewDto } from './overview-schema';
import { BRANCH_TRADER_AVATAR_TONE, FALLBACK_BRANCH_ROOT_INITIALS, R2_PRESETS } from './constants';
import {
  byLotsDesc,
  getInitials,
  isRecent,
  isSameMonth,
  mapHistoryEntry,
  orMissing,
  sumMetrics,
  toMetric,
  withActiveDealFallback
} from './mappers';
import type { AgreementHistoryItemDto, DownlineTreeDto, TreeNodeDto } from './schema';
import { mapFlow, toCents } from './split';
import { NetworkRole, type BranchOverview, type BranchTrader } from './types';

/** What the F1 kept from each trader, by trader id. */
export type KeptByTrader = ReadonlyMap<string, number | null>;

export interface BranchOverviewInput {
  tree: DownlineTreeDto;
  // Null when it could not be loaded
  history: AgreementHistoryItemDto[] | null;
  // Null when no R2 deal exists yet
  r2: number | null;
  r2Since?: string | null;
  keptByTrader: KeptByTrader;
  /** All-time summary; null when the backend has none. */
  earnings: EarningsSummary | null;
  /** ISO timestamp that "this month" and "new" are measured against. */
  now: string;
}

export function mapKeptByTrader(overview: OverviewDto | null): KeptByTrader {
  return new Map(
    (overview?.topTraders ?? []).map((trader) => [trader.id ?? '', toMetric(trader.keepAmount)])
  );
}

/** The summary also covers own trades and those of traders who left; the tree does not. */
function mapTotals(
  earnings: EarningsSummary | null,
  viewer: DownlineTreeDto['viewer'],
  traders: BranchTrader[]
): { branchReceived: number | null; youKeep: number | null } {
  if (earnings) {
    return {
      branchReceived: toCents(earnings.groups.reduce((sum, group) => sum + group.branch, 0)),
      youKeep: toCents(earnings.mine.net)
    };
  }
  const youKeep = toMetric(viewer?.total_commission);
  return {
    branchReceived: sumMetrics([youKeep, ...traders.map((trader) => trader.traderReceived)]),
    youKeep
  };
}

function mapBranchTrader(
  node: TreeNodeDto,
  index: number,
  keptByTrader: KeptByTrader,
  now: string
): BranchTrader {
  const name = node.user_name || `Trader ${index + 1}`;
  const lots = toMetric(node.total_lots);
  const flow = mapFlow(node.flow, NetworkRole.F1);
  const traderReceived = flow ? flow.trader : toMetric(node.total_commission);
  const youKeep = flow ? flow.mine : (keptByTrader.get(node.id) ?? null);
  return {
    id: node.id,
    name,
    initials: getInitials(name),
    tone: BRANCH_TRADER_AVATAR_TONE,
    lots,
    branchReceived: flow ? flow.branch : sumMetrics([traderReceived, youKeep]),
    traderReceived,
    youKeep,
    hasTrades: (lots ?? 0) > 0,
    isNew: isRecent(node.linked_at, now),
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
  now
}: BranchOverviewInput): BranchOverview {
  const viewer = tree.viewer;
  const downlines = tree.downlines ?? [];
  const traders = downlines
    .map((node, index) => mapBranchTrader(node, index, keptByTrader, now))
    .toSorted(byLotsDesc);
  // For an F1 viewer total_lots already covers the branch, each trader from their link time on
  const lots = toMetric(viewer?.total_lots);
  const totals = mapTotals(earnings, viewer, traders);

  return {
    stats: {
      traders: traders.length,
      linkedThisMonth: downlines.filter((node) => isSameMonth(node.linked_at, now)).length,
      activeTraders: traders.filter((trader) => trader.hasTrades).length,
      totalLots: lots,
      ...totals
    },
    root: {
      initials: getInitials(viewer?.user_name || FALLBACK_BRANCH_ROOT_INITIALS),
      lots,
      ...totals
    },
    traders,
    r2,
    draftR2: r2,
    r2Presets: [...R2_PRESETS],
    history: history && withActiveDealFallback(history.map(mapHistoryEntry), r2, r2Since)
  };
}
