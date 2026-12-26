import {
  HEALTHY_SCORE_BASELINE,
  MAX_HEALTH_SCORE,
  MIN_HEALTH_SCORE,
  PLAYBOOK_LIMIT
} from './constants';
import type { PlaybookContext, PlaybookRule } from './playbook-context';
import {
  clawbackRule,
  negativeBalanceRule,
  pendingPayoutRule,
  personalSummaryRule
} from './playbook-money-rules';
import {
  churnRule,
  dealEfficiencyRule,
  idleBranchRule,
  topBranchRule,
  unlinkedRule
} from './playbook-network-rules';
import type { ActionPlaybookItem } from './types';

// Most urgent first: only the first PLAYBOOK_LIMIT items are shown
const RULES: readonly PlaybookRule[] = [
  negativeBalanceRule,
  clawbackRule,
  churnRule,
  unlinkedRule,
  dealEfficiencyRule,
  topBranchRule,
  idleBranchRule,
  personalSummaryRule,
  pendingPayoutRule
];

export function buildPlaybook(context: PlaybookContext): {
  playbook: ActionPlaybookItem[];
  score: number;
} {
  const findings = RULES.flatMap((rule) => rule(context) ?? []);
  const penalty = findings.reduce((sum, finding) => sum + (finding.penalty ?? 0), 0);
  return {
    playbook: findings.flatMap((finding) => finding.item ?? []).slice(0, PLAYBOOK_LIMIT),
    score: Math.max(MIN_HEALTH_SCORE, Math.min(MAX_HEALTH_SCORE, HEALTHY_SCORE_BASELINE - penalty))
  };
}
