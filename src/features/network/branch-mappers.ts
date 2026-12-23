import type { OverviewDto } from '@/features/home/schema';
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
import type { BranchOverview, BranchTrader } from './types';

/** What the F1 kept from each trader, by trader id. */
export type KeptByTrader = ReadonlyMap<string, number | null>;

export interface BranchOverviewInput {
  tree: DownlineTreeDto;
  history: AgreementHistoryItemDto[];
  // Null when no R2 deal exists yet
  r2: number | null;
  r2Since?: string | null;
  keptByTrader: KeptByTrader;
  /** ISO timestamp that "this month" and "new" are measured against. */
  now: string;
}

export function mapKeptByTrader(overview: OverviewDto | null): KeptByTrader {
  return new Map(
    (overview?.topTraders ?? []).map((trader) => [trader.id ?? '', toMetric(trader.keepAmount)])
  );
}

function mapBranchTrader(
  node: TreeNodeDto,
  index: number,
  keptByTrader: KeptByTrader,
  now: string
): BranchTrader {
  const name = node.user_name || `Trader ${index + 1}`;
  const lots = toMetric(node.total_lots);
  const traderReceived = toMetric(node.total_commission);
  const youKeep = keptByTrader.get(node.id) ?? null;
  return {
    id: node.id,
    name,
    initials: getInitials(name),
    tone: BRANCH_TRADER_AVATAR_TONE,
    lots,
    branchReceived: sumMetrics([traderReceived, youKeep]),
    traderReceived,
    youKeep,
    hasTrades: (lots ?? 0) > 0,
    isNew: isRecent(node.linked_at, now),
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
  now
}: BranchOverviewInput): BranchOverview {
  const viewer = tree.viewer;
  const downlines = tree.downlines ?? [];
  const traders = downlines
    .map((node, index) => mapBranchTrader(node, index, keptByTrader, now))
    .toSorted(byLotsDesc);
  // Empty when the backend has no code; never substitute a seed code
  const code = viewer?.referral_code || '';
  // For an F1 viewer total_lots already covers the branch, each trader from their link time on
  const lots = toMetric(viewer?.total_lots);
  const youKeep = toMetric(viewer?.total_commission);
  const branchReceived = sumMetrics([youKeep, ...traders.map((trader) => trader.traderReceived)]);

  return {
    stats: {
      traders: traders.length,
      activeTraders: traders.filter((trader) => trader.hasTrades).length,
      totalLots: lots,
      branchReceived,
      youKeep
    },
    root: {
      initials: getInitials(viewer?.user_name || FALLBACK_BRANCH_ROOT_INITIALS),
      code,
      lots,
      branchReceived,
      youKeep
    },
    traders,
    r2,
    draftR2: r2,
    r2Presets: [...R2_PRESETS],
    history: withActiveDealFallback(history.map(mapHistoryEntry), r2, r2Since),
    referral: {
      code,
      linkedThisMonth: downlines.filter((node) => isSameMonth(node.linked_at, now)).length
    }
  };
}
