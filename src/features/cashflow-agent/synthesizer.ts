import type { OverviewDto } from '@/features/network/overview-schema';
import type { DownlineTreeDto } from '@/features/network/schema';
import type { NetworkOverview } from '@/features/network/types';
import type { TradeListItem } from '@/features/trades/types';
import {
  WithdrawalDtoStatus,
  type WalletBalanceDto,
  type WithdrawalRecordDto
} from '@/features/wallet-center/types';
import { PersonaTier } from '@/lib/view-persona';
import { buildBranches } from './branches';
import { analyzeChurnSignals, computeMomentum } from './churn-analysis';
import { analyzeClawbacks } from './clawback-analysis';
import {
  DAYS_IN_MONTH,
  DEFAULT_CURRENCY,
  DOWNLINE_PROMPT_PRESETS,
  HEALTH_CRITICAL_THRESHOLD,
  HEALTH_WATCH_THRESHOLD,
  PERSONAL_PROMPT_PRESETS
} from './constants';
import { CashflowDataSource, CashflowHealthStatus, CashflowPeriod } from './enums';
import { buildPlaybook } from './playbook';
import { heldParams } from './playbook-context';
import { analyzeSymbolMix } from './symbol-mix';
import { toNumber } from './trade-flow';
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

function resolveHealthStatus(score: number): CashflowHealthStatus {
  if (score <= HEALTH_CRITICAL_THRESHOLD) return CashflowHealthStatus.CRITICAL;
  if (score <= HEALTH_WATCH_THRESHOLD) return CashflowHealthStatus.WATCH;
  return CashflowHealthStatus.HEALTHY;
}

/** Synthesizes a 4-pillar financial intelligence briefing from live portal endpoints. */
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
    withdrawals,
    trades = []
  } = snapshot;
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
  const dailyRunRateUsd = toNumber(commission?.avgPerDay);
  const projected30dUsd = Number((dailyRunRateUsd * DAYS_IN_MONTH).toFixed(2));
  const grossCommission = clawback.grossUsd;
  const totalVolumeLots = toNumber(overview?.metrics?.totalVolume ?? overview?.totalVolume);

  const availableBalance = balance?.availableBalance ?? toNumber(overview?.availableBalance);
  const heldBalance = balance?.heldBalance ?? 0;
  const activeWithdrawalPending = withdrawals
    .filter((w) => w.status && PENDING_WITHDRAWAL_STATUSES.has(w.status))
    .reduce((sum, w) => sum + w.amount, 0);
  const pendingPayout = Math.max(balance?.pendingBalance ?? 0, activeWithdrawalPending);
  const withdrawnTotal = balance?.totalWithdrawn ?? toNumber(overview?.totalWithdrawn);
  const netCashflow = availableBalance + pendingPayout;
  const activeBranchesCount = branches.filter(
    (b) => b.volumeLots > 0 || b.commissionUsd > 0
  ).length;
  const unlinkedCount = tree?.unlinked?.length ?? 0;

  const churnSignals = analyzeChurnSignals({ trades, tree, branches, tier, nowIso });
  const momentumPct = computeMomentum(trades, nowIso);

  const { playbook, score } = buildPlaybook({
    tier,
    branches,
    clawback,
    churnSignals,
    availableBalance,
    heldBalance,
    pendingPayout,
    totalCommission,
    unlinkedCount,
    currency
  });

  const healthStatus = resolveHealthStatus(score);
  const headlineKey =
    tier === PersonaTier.F2 ? 'briefing.headlinePersonal' : 'briefing.headlineDownline';

  return {
    generatedAt: nowIso,
    period,
    tier,
    source: CashflowDataSource.LIVE_SYNTHESIS,
    healthScore: score,
    healthStatus,
    headlineKey,
    headlineParams: {
      branches: branches.length,
      active: activeBranchesCount,
      commission: totalCommission.toFixed(2),
      net: netCashflow.toFixed(2),
      projected: projected30dUsd.toFixed(2),
      ...heldParams(heldBalance),
      currency
    },
    summary: {
      totalCommission,
      commissionDays,
      grossCommission,
      clawbackLoss: clawback.totalLossUsd,
      clawbackRatePercent: clawback.ratePercent,
      totalVolumeLots,
      availableBalance,
      heldBalance,
      pendingPayout,
      withdrawnTotal,
      netCashflow,
      dailyRunRateUsd,
      projected30dUsd,
      momentumPct,
      activeBranchesCount,
      unlinkedCount,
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
