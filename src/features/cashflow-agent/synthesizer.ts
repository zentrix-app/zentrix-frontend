import type { OverviewDto } from '@/features/network/overview-schema';
import type { DownlineTreeDto } from '@/features/network/schema';
import type { NetworkOverview } from '@/features/network/types';
import type { TradeListItem } from '@/features/trades/types';
import {
  WithdrawalDtoStatus,
  type WalletBalanceDto,
  type WithdrawalRecordDto
} from '@/features/wallet-center/types';
import { formatAmount } from '@/lib/format-number';
import { PersonaTier } from '@/lib/view-persona';
import { buildBranches } from './branches';
import { analyzeChurnSignals, computeMomentum } from './churn-analysis';
import { analyzeClawbacks } from './clawback-analysis';
import {
  DAYS_IN_MONTH,
  DEFAULT_CURRENCY,
  DOWNLINE_PROMPT_PRESETS,
  PERSONAL_PROMPT_PRESETS
} from './constants';
import { yesNo } from './chat-reply-format';
import { CashflowDataSource, CashflowPeriod } from './enums';
import { buildPlaybook } from './playbook';
import { downlineUnit } from './playbook-context';
import { analyzeSymbolMix } from './symbol-mix';
import { toNumber, toOwnTrade } from './trade-flow';
import type { CashflowBriefing } from './types';

export interface LiveCashflowSnapshot {
  tier: PersonaTier;
  period: CashflowPeriod;
  nowIso: string;
  tree: DownlineTreeDto | null;
  networkOverview?: NetworkOverview | null;
  viewerR2Rate?: number | null;
  overview: OverviewDto | null;
  balance: WalletBalanceDto | null;
  withdrawals: WithdrawalRecordDto[];
  trades?: TradeListItem[];
}

const PENDING_WITHDRAWAL_STATUSES: ReadonlySet<WithdrawalDtoStatus> = new Set([
  WithdrawalDtoStatus.REQUESTED,
  WithdrawalDtoStatus.PENDING_APPROVAL,
  WithdrawalDtoStatus.PENDING,
  WithdrawalDtoStatus.BROADCAST,
  WithdrawalDtoStatus.NEEDS_REVIEW
]);

/** The briefing from live portal endpoints, for when the AI backend does not answer. */
export function synthesizeCashflowBriefing(snapshot: LiveCashflowSnapshot): CashflowBriefing {
  const {
    tier,
    period,
    nowIso,
    tree,
    networkOverview,
    viewerR2Rate = null,
    overview,
    balance,
    withdrawals
  } = snapshot;
  const trades = (snapshot.trades ?? []).map(toOwnTrade);
  const currency = balance?.currency || overview?.commission?.currency || DEFAULT_CURRENCY;

  const clawback = analyzeClawbacks(trades, tier);
  const symbolMix = analyzeSymbolMix(trades);
  const branches = buildBranches({
    tier,
    tree,
    networkOverview,
    viewerR2Rate,
    clawback
  });

  const commission = overview?.commission;
  const totalCommission = toNumber(commission?.total);
  const commissionDays = commission?.points?.length ?? 0;
  const projected30dUsd = Number((toNumber(commission?.avgPerDay) * DAYS_IN_MONTH).toFixed(2));

  const availableBalance = balance?.availableBalance ?? toNumber(overview?.availableBalance);
  const heldBalance = balance?.heldBalance ?? 0;
  const activeWithdrawalPending = withdrawals
    .filter((w) => w.status && PENDING_WITHDRAWAL_STATUSES.has(w.status))
    .reduce((sum, w) => sum + w.amount, 0);
  const pendingPayout = Math.max(balance?.pendingBalance ?? 0, activeWithdrawalPending);
  const withdrawnTotal = balance?.totalWithdrawn ?? toNumber(overview?.totalWithdrawn);
  const activeBranchesCount = branches.filter(
    (b) => b.volumeLots > 0 || b.commissionUsd > 0
  ).length;
  const unlinkedCount = tree?.unlinked?.length ?? 0;

  const churnSignals = analyzeChurnSignals({ trades, branches, tier, nowIso });
  const momentumPct = computeMomentum(trades, nowIso);

  const playbook = buildPlaybook({
    tier,
    branches,
    clawback,
    churnSignals,
    availableBalance,
    pendingPayout,
    unlinkedCount,
    currency
  });
  const headlineKey =
    tier === PersonaTier.F2 ? 'briefing.headlinePersonal' : 'briefing.headlineDownline';

  return {
    generatedAt: nowIso,
    period,
    tier,
    source: CashflowDataSource.LIVE_SYNTHESIS,
    headlineKey,
    headlineParams: {
      unit: downlineUnit(tier),
      hasBranches: yesNo(branches.length > 0),
      branches: branches.length,
      active: activeBranchesCount,
      hasHeld: yesNo(heldBalance > 0),
      held: formatAmount(heldBalance),
      currency
    },
    summary: {
      totalCommission,
      commissionDays,
      clawbackLoss: clawback.totalLossUsd,
      availableBalance,
      heldBalance,
      pendingPayout,
      withdrawnTotal,
      projected30dUsd,
      momentumPct,
      activeBranchesCount,
      currency
    },
    playbook,
    branches,
    clawback,
    churnSignals,
    symbolMix,
    productAnalysis: null,
    viewerR2Rate,
    suggestedPrompts:
      tier === PersonaTier.F2 ? [...PERSONAL_PROMPT_PRESETS] : [...DOWNLINE_PROMPT_PRESETS]
  };
}
