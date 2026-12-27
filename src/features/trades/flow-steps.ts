import { TradeScope, type BranchTradeDetail, type TradeDetail, type TradeRecipient } from './types';

const LEVELS = ['F0', 'F1', 'F2'] as const;
export type FlowLevel = (typeof LEVELS)[number];

export interface FlowStep {
  level: FlowLevel;
  // Absent for a level the trade paid nothing, and for the F0 in an F1's view
  recipient?: TradeRecipient;
  received: number;
  // Goes on to the next level
  passed: number;
}

/**
 * The money's way down, one level at a time: the F0 gets the whole payout and hands the branch its
 * part, the F1 hands the trader theirs. A level that kept nothing is still a step.
 */
export function flowSteps(trade: TradeDetail | BranchTradeDetail): FlowStep[] {
  const byLevel = new Map(trade.recipients.map((r) => [r.level, r]));
  const paid = LEVELS.map((level) => byLevel.get(level)?.original ?? 0);
  const last = LEVELS.findLastIndex((level) => byLevel.has(level));
  const inBranch = trade.scope === TradeScope.BRANCH;
  // Without the payout an F1's way starts at the F0's hand-over
  const first = inBranch && trade.payout === undefined ? 1 : 0;

  let received = inBranch ? (trade.payout ?? trade.branchAmount) : trade.commission;
  return LEVELS.slice(first, last + 1).map((level, i) => {
    const passed = paid.slice(first + i + 1).reduce((sum, amount) => sum + amount, 0);
    const step = { level, recipient: byLevel.get(level), received, passed };
    received = passed;
    return step;
  });
}
