import {
  cashflowSummary,
  clawbackAudit,
  commissionEfficiency,
  withdrawalLiquidity
} from './chat-money-replies';
import { branchDrilldown, riskAndAlerts, topContributors } from './chat-network-replies';
import type { ReplyBuilder } from './chat-reply-format';
import { ChatIntent } from './enums';

export const REPLY_BUILDERS: Record<ChatIntent, ReplyBuilder> = {
  [ChatIntent.CLAWBACK_AUDIT]: clawbackAudit,
  [ChatIntent.TOP_CONTRIBUTORS]: topContributors,
  [ChatIntent.RISK_AND_ALERTS]: riskAndAlerts,
  [ChatIntent.WITHDRAWAL_LIQUIDITY]: withdrawalLiquidity,
  [ChatIntent.COMMISSION_EFFICIENCY]: commissionEfficiency,
  [ChatIntent.BRANCH_DRILLDOWN]: branchDrilldown,
  [ChatIntent.SUMMARY]: cashflowSummary
};
