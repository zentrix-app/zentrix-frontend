import { TRADE_QUERY_KEYS, TRADE_TYPE_CLAWBACK } from '@/features/trades/constants';
import { tradesHref } from '@/features/trades/links';
import { PersonaTier } from '@/lib/view-persona';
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
  pendingPayout: number;
  unlinkedCount: number;
  currency: string;
}

/** Looks at one thing; null when there is nothing to do about it. */
export type PlaybookRule = (context: PlaybookContext) => ActionPlaybookItem | null;

export const ALL_CLAWBACKS_HREF = tradesHref({ [TRADE_QUERY_KEYS.TYPE]: TRADE_TYPE_CLAWBACK });

/** An F0's direct downline is a whole branch, an F1's is one trader. */
export const downlineUnit = (tier: PersonaTier) => (tier === PersonaTier.F0 ? 'branch' : 'trader');
