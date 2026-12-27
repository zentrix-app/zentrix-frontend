import { PLAYBOOK_LIMIT } from './constants';
import type { PlaybookContext, PlaybookRule } from './playbook-context';
import { clawbackRule, negativeBalanceRule, pendingPayoutRule } from './playbook-money-rules';
import {
  churnRule,
  concentrationRule,
  dealEfficiencyRule,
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
  concentrationRule,
  pendingPayoutRule
];

export const buildPlaybook = (context: PlaybookContext): ActionPlaybookItem[] =>
  RULES.flatMap((rule) => rule(context) ?? []).slice(0, PLAYBOOK_LIMIT);
