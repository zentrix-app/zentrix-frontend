import { BRANCH_TRADER_AVATAR_TONE, FALLBACK_BRANCH_ROOT_INITIALS, R2_PRESETS } from './constants';
import { getInitials, mapHistoryEntry, orMissing, withActiveDealFallback } from './mappers';
import type { AgreementHistoryItemDto, DownlineTreeDto, TreeNodeDto } from './schema';
import type { BranchOverview, BranchTrader } from './types';

export interface BranchOverviewInput {
  tree: DownlineTreeDto;
  history: AgreementHistoryItemDto[];
  // Null when no R2 deal exists yet
  r2: number | null;
  /** ISO timestamp used when the viewer has no creation date. */
  now: string;
}

function mapBranchTrader(node: TreeNodeDto, index: number): BranchTrader {
  const name = node.user_name || `Trader ${index + 1}`;
  return {
    id: node.id,
    name,
    initials: getInitials(name),
    tone: BRANCH_TRADER_AVATAR_TONE,
    lots: 0,
    branchReceived: 0,
    traderReceived: 0,
    youKeep: 0,
    hasTrades: false,
    isNew: false,
    tradeId: null,
    email: orMissing(node.user_email),
    account: orMissing(node.account_number)
  };
}

export function mapBranchOverview({ tree, history, r2, now }: BranchOverviewInput): BranchOverview {
  const viewer = tree.viewer;
  const traders = (tree.downlines ?? []).map(mapBranchTrader);
  // Empty when the backend has no code; never substitute a seed code
  const code = viewer?.referral_code || '';

  return {
    stats: {
      traders: traders.length,
      activeTraders: traders.length,
      monthLots: 0,
      branchReceived: 0,
      youKeep: 0
    },
    root: {
      initials: getInitials(viewer?.user_name || FALLBACK_BRANCH_ROOT_INITIALS),
      code,
      lots: 0,
      branchReceived: 0,
      youKeep: 0
    },
    traders,
    r2,
    draftR2: r2,
    r2Presets: [...R2_PRESETS],
    history: withActiveDealFallback(history.map(mapHistoryEntry), r2, viewer?.created_at || now),
    referral: { code, linkedThisMonth: traders.length }
  };
}
