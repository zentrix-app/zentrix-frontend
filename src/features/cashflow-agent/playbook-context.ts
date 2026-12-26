import { TRADE_QUERY_KEYS, TRADE_TYPE_CLAWBACK } from '@/features/trades/constants';
import { PersonaTierEnum, type PersonaTier } from '@/lib/view-persona';
import { tradesHref } from './trade-flow';
import type {
  ActionPlaybookItem,
  ChurnSignalItem,
  ClawbackAnalysis,
  DownlineCashflowNode
} from './types';

export interface PlaybookContext {
  tier: PersonaTier;
  branches: DownlineCashflowNode[];
  clawback: ClawbackAnalysis;
  churnSignals: ChurnSignalItem[];
  availableBalance: number;
  heldBalance: number;
  pendingPayout: number;
  totalCommission: number;
  unlinkedCount: number;
  currency: string;
}

export interface PlaybookFinding {
  // Points taken off the health score
  penalty?: number;
  item?: ActionPlaybookItem;
}

/** Looks at one thing; null when there is nothing to say about it. */
export type PlaybookRule = (context: PlaybookContext) => PlaybookFinding | null;

export const ALL_CLAWBACKS_HREF = tradesHref({ [TRADE_QUERY_KEYS.TYPE]: TRADE_TYPE_CLAWBACK });

/** An F0's direct downline is a whole branch, an F1's is one trader. */
export const downlineUnit = (tier: PersonaTier) =>
  tier === PersonaTierEnum.F0 ? 'branch' : 'trader';

/** `hasHeld` drops the held part of a sentence when nothing is held. */
export function heldParams(heldBalance: number) {
  return { hasHeld: heldBalance > 0 ? 'yes' : 'no', held: heldBalance.toFixed(2) };
}
