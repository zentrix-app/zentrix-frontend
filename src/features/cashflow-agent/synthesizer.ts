import { ROUTES } from '@/config/routes';
import type { OverviewDto } from '@/features/home/schema';
import type { DownlineTreeDto, TreeNodeDto } from '@/features/network/schema';
import { NetworkRole, type NetworkOverview } from '@/features/network/types';
import type { TradeListItem } from '@/features/trades/types';
import { TRADE_QUERY_KEYS, TRADE_TYPE_CLAWBACK } from '@/features/trades/constants';
import {
  WithdrawalDtoStatus,
  type WalletBalanceDto,
  type WithdrawalRecordDto
} from '@/features/wallet-center/types';
import { PersonaTierEnum, type PersonaTier } from '@/lib/view-persona';
import {
  CLAWBACK_CRITICAL_PERCENT,
  CLAWBACK_WARN_PERCENT,
  CONCENTRATION_WARN_PERCENT,
  DAYS_IN_MONTH,
  DEFAULT_CURRENCY,
  DOWNLINE_PROMPT_PRESETS,
  HEALTHY_SCORE_BASELINE,
  HEALTH_CRITICAL_THRESHOLD,
  HEALTH_WATCH_THRESHOLD,
  HIGH_RATE_THRESHOLD_PERCENT,
  LOW_VOLUME_LOTS_THRESHOLD,
  MAX_HEALTH_SCORE,
  MIN_HEALTH_SCORE,
  PERSONAL_PROMPT_PRESETS,
  SCORE_PENALTY_CHURN,
  SCORE_PENALTY_CLAWBACK_HIGH,
  SCORE_PENALTY_CONCENTRATION,
  SCORE_PENALTY_IDLE,
  SCORE_PENALTY_NEGATIVE_BALANCE,
  SCORE_PENALTY_PENDING_LOCK,
  TOP_BRANCHES_LIMIT,
  BRANCH_CLAWBACK_CRITICAL_RATIO
} from './constants';
import {
  CashflowDataSource,
  CashflowHealthStatus,
  CashflowPeriod,
  ChurnSignalType,
  DealEfficiencyFlag,
  InsightCategory,
  InsightSeverity
} from './enums';
import {
  analyzeChurnSignals,
  analyzeClawbacks,
  analyzeSymbolMix,
  computeMomentum
} from './intelligence';
import type {
  ActionPlaybookItem,
  CashflowBriefing,
  ChurnSignalItem,
  ClawbackAnalysis,
  DownlineCashflowNode
} from './types';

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

function toNumber(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

// `hasHeld` drops the held part of a sentence when nothing is held
function heldParams(heldBalance: number) {
  return { hasHeld: heldBalance > 0 ? 'yes' : 'no', held: heldBalance.toFixed(2) };
}

function resolveBranchFlag(params: {
  tier: PersonaTier;
  rate: number | null;
  volumeLots: number;
  sharePercent: number;
}): DealEfficiencyFlag {
  if (params.tier === PersonaTierEnum.F0 && params.rate === null) {
    return DealEfficiencyFlag.NO_DEAL;
  }
  if (
    params.rate !== null &&
    params.rate >= HIGH_RATE_THRESHOLD_PERCENT &&
    params.volumeLots < LOW_VOLUME_LOTS_THRESHOLD
  ) {
    return DealEfficiencyFlag.HIGH_RATE_LOW_VOL;
  }
  if (params.sharePercent >= 30 || params.volumeLots >= 50) {
    return DealEfficiencyFlag.TOP_PERFORMER;
  }
  return DealEfficiencyFlag.BALANCED;
}

function buildBranches(params: {
  tier: PersonaTier;
  tree: DownlineTreeDto | null;
  networkOverview?: NetworkOverview | null;
  viewerR2Rate?: number | null;
  clawback: ClawbackAnalysis;
}): DownlineCashflowNode[] {
  const { tier, tree, networkOverview, viewerR2Rate, clawback } = params;
  if (tier === PersonaTierEnum.F2 || !tree?.downlines?.length) return [];

  const targetRole = tier === PersonaTierEnum.F0 ? NetworkRole.F1 : NetworkRole.F2;
  const f2ByParent = new Map<string, TreeNodeDto[]>();
  const agentMetaMap = new Map((networkOverview?.agents ?? []).map((agent) => [agent.id, agent]));
  const offenderById = new Map(clawback.offenders.map((o) => [o.id, o]));

  for (const node of tree.downlines) {
    if (node.role === NetworkRole.F2 && node.parent_tenant_user_id) {
      const bucket = f2ByParent.get(node.parent_tenant_user_id) ?? [];
      bucket.push(node);
      f2ByParent.set(node.parent_tenant_user_id, bucket);
    }
  }

  const directNodes = tree.downlines.filter((node) => node.role === targetRole);
  const rawNodes = directNodes.map((node, index) => {
    const children = f2ByParent.get(node.id) ?? [];
    const childCommission = children.reduce(
      (sum, child) => sum + toNumber(child.total_commission),
      0
    );
    // total_lots of an F1 includes their traders; total_commission is the member's own
    const volumeLots = toNumber(node.total_lots);
    const commissionUsd = toNumber(node.total_commission) + childCommission;
    const agentMeta = agentMetaMap.get(node.id);
    const r1Rate = tier === PersonaTierEnum.F0 ? (agentMeta?.r1 ?? null) : null;
    const r2Rate = tier === PersonaTierEnum.F0 ? (agentMeta?.r2 ?? null) : (viewerR2Rate ?? null);

    return {
      id: node.id,
      name: node.user_name || `${targetRole} #${index + 1}`,
      code: node.referral_code || node.account_number || node.id.slice(0, 8),
      role: targetRole,
      volumeLots,
      commissionUsd,
      clawbackUsd: offenderById.get(node.id)?.clawbackUsd ?? 0,
      r1Rate,
      r2Rate,
      subMemberCount: children.length
    };
  });

  const totalCommission = rawNodes.reduce((sum, item) => sum + item.commissionUsd, 0);
  const totalVolume = rawNodes.reduce((sum, item) => sum + item.volumeLots, 0);

  return rawNodes
    .map((item) => {
      const sharePercent =
        totalCommission > 0
          ? (item.commissionUsd / totalCommission) * 100
          : totalVolume > 0
            ? (item.volumeLots / totalVolume) * 100
            : 0;
      const spreadMarginPct =
        tier === PersonaTierEnum.F0 && item.r1Rate !== null
          ? Number((100 - item.r1Rate).toFixed(1))
          : tier === PersonaTierEnum.F1 && item.r2Rate !== null
            ? Number((100 - item.r2Rate).toFixed(1))
            : null;
      const efficiencyFlag = resolveBranchFlag({
        tier,
        rate: tier === PersonaTierEnum.F0 ? item.r1Rate : item.r2Rate,
        volumeLots: item.volumeLots,
        sharePercent
      });
      const health =
        item.clawbackUsd > 0 &&
        item.clawbackUsd >=
          (offenderById.get(item.id)?.grossUsd ?? 0) * BRANCH_CLAWBACK_CRITICAL_RATIO
          ? CashflowHealthStatus.CRITICAL
          : item.volumeLots <= 0 && item.commissionUsd <= 0
            ? CashflowHealthStatus.WATCH
            : CashflowHealthStatus.HEALTHY;

      return {
        ...item,
        sharePercent: Number(sharePercent.toFixed(1)),
        spreadMarginPct,
        efficiencyFlag,
        health
      };
    })
    .toSorted((a, b) => b.commissionUsd - a.commissionUsd || b.volumeLots - a.volumeLots)
    .slice(0, TOP_BRANCHES_LIMIT);
}

function buildPlaybook(params: {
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
}): { playbook: ActionPlaybookItem[]; score: number } {
  const playbook: ActionPlaybookItem[] = [];
  // An F0's direct downline is a whole branch, an F1's is one trader
  const unit = params.tier === PersonaTierEnum.F0 ? 'branch' : 'trader';
  let score = HEALTHY_SCORE_BASELINE;

  if (params.availableBalance < 0) {
    score -= SCORE_PENALTY_NEGATIVE_BALANCE;
    playbook.push({
      id: 'negative-balance',
      severity: InsightSeverity.CRITICAL,
      category: InsightCategory.NEGATIVE_BALANCE,
      titleKey: 'insights.negativeBalanceTitle',
      summaryKey: 'insights.negativeBalanceSummary',
      params: { amount: Math.abs(params.availableBalance).toFixed(2), currency: params.currency },
      impactUsd: Math.abs(params.availableBalance),
      metricValue: `${params.availableBalance.toFixed(2)} ${params.currency}`,
      href: `${ROUTES.DASHBOARD.TRADES}?${TRADE_QUERY_KEYS.TYPE}=${TRADE_TYPE_CLAWBACK}`,
      actionLabelKey: 'playbook.auditClawbackCta'
    });
  }

  if (params.clawback.totalLossUsd > 0) {
    const isCritical = params.clawback.ratePercent >= CLAWBACK_CRITICAL_PERCENT;
    if (params.clawback.ratePercent >= CLAWBACK_WARN_PERCENT) {
      score -= SCORE_PENALTY_CLAWBACK_HIGH;
    }
    const topSym = params.clawback.bySymbol[0]?.symbol ?? 'ALL';
    playbook.push({
      id: 'clawback-erosion',
      severity: isCritical ? InsightSeverity.CRITICAL : InsightSeverity.WARNING,
      category: InsightCategory.CLAWBACK_EROSION,
      titleKey: 'insights.clawbackTitle',
      summaryKey: 'insights.clawbackSummary',
      params: {
        amount: params.clawback.totalLossUsd.toFixed(2),
        rate: params.clawback.ratePercent,
        symbol: topSym,
        count: params.clawback.affectedTradesCount,
        currency: params.currency
      },
      impactUsd: params.clawback.totalLossUsd,
      metricValue: `-${params.clawback.totalLossUsd.toFixed(2)} ${params.currency}`,
      href:
        params.clawback.bySymbol[0]?.href ??
        `${ROUTES.DASHBOARD.TRADES}?${TRADE_QUERY_KEYS.TYPE}=${TRADE_TYPE_CLAWBACK}`,
      actionLabelKey: 'playbook.auditClawbackCta'
    });
  }

  const coolingSignal = params.churnSignals.find((s) => s.type === ChurnSignalType.COOLING);
  if (coolingSignal) {
    score -= SCORE_PENALTY_CHURN;
    playbook.push({
      id: 'churn-cooling',
      severity: InsightSeverity.WARNING,
      category: InsightCategory.CHURN_RISK,
      titleKey: 'insights.churnTitle',
      summaryKey: 'insights.churnSummary',
      params: {
        unit,
        name: coolingSignal.name,
        drop: coolingSignal.dropPercent ?? 0,
        atRisk: coolingSignal.atRiskUsd.toFixed(2),
        currency: params.currency
      },
      impactUsd: coolingSignal.atRiskUsd,
      metricValue: `-${coolingSignal.dropPercent ?? 0}%`,
      href: coolingSignal.href,
      branchId: coolingSignal.id,
      branchName: coolingSignal.name,
      actionLabelKey: 'playbook.inspectTradesCta'
    });
  }

  if (params.tier !== PersonaTierEnum.F2 && params.unlinkedCount > 0) {
    playbook.push({
      id: 'unlinked-pool',
      severity: InsightSeverity.INFO,
      category: InsightCategory.IDLE_NETWORK,
      titleKey: 'insights.unlinkedTitle',
      summaryKey: 'insights.unlinkedSummary',
      params: { count: params.unlinkedCount },
      metricValue: String(params.unlinkedCount),
      href: ROUTES.DASHBOARD.NETWORK,
      actionLabelKey: 'playbook.openNetworkCta'
    });
  }

  if (params.tier !== PersonaTierEnum.F2 && params.branches.length > 0) {
    const overpaid = params.branches.find(
      (b) => b.efficiencyFlag === DealEfficiencyFlag.HIGH_RATE_LOW_VOL
    );
    if (overpaid) {
      playbook.push({
        id: 'deal-efficiency',
        severity: InsightSeverity.WARNING,
        category: InsightCategory.COMMISSION_SPLIT,
        titleKey: 'insights.dealInefficientTitle',
        summaryKey: 'insights.dealInefficientSummary',
        params: {
          name: overpaid.name,
          rate: overpaid.r1Rate ?? 0,
          lots: overpaid.volumeLots.toFixed(2)
        },
        metricValue: `${overpaid.r1Rate ?? 0}% R1`,
        href: `${ROUTES.DASHBOARD.NETWORK}?node=${encodeURIComponent(overpaid.id)}`,
        branchId: overpaid.id,
        branchName: overpaid.name,
        actionLabelKey: 'playbook.adjustDealCta'
      });
    }

    const topBranch = params.branches[0];
    if (topBranch.sharePercent >= CONCENTRATION_WARN_PERCENT && params.branches.length > 1) {
      score -= SCORE_PENALTY_CONCENTRATION;
      playbook.push({
        id: 'branch-concentration',
        severity: InsightSeverity.WARNING,
        category: InsightCategory.CONCENTRATION,
        titleKey: 'insights.concentrationTitle',
        summaryKey: 'insights.concentrationSummary',
        params: { unit, name: topBranch.name, share: topBranch.sharePercent },
        branchId: topBranch.id,
        branchName: topBranch.name,
        metricValue: `${topBranch.sharePercent}%`,
        href: `${ROUTES.DASHBOARD.NETWORK}?node=${encodeURIComponent(topBranch.id)}`,
        actionLabelKey: 'playbook.openNetworkCta'
      });
    } else if (topBranch.commissionUsd > 0 || topBranch.volumeLots > 0) {
      playbook.push({
        id: 'top-contributor',
        severity: InsightSeverity.POSITIVE,
        category: InsightCategory.COMMISSION_SPLIT,
        titleKey: 'insights.topBranchTitle',
        summaryKey: 'insights.topBranchSummary',
        params: {
          unit,
          name: topBranch.name,
          amount: topBranch.commissionUsd.toFixed(2),
          lots: topBranch.volumeLots.toFixed(2),
          currency: params.currency
        },
        branchId: topBranch.id,
        branchName: topBranch.name,
        metricValue: `${topBranch.commissionUsd.toFixed(2)} ${params.currency}`,
        href: `${ROUTES.DASHBOARD.NETWORK}?node=${encodeURIComponent(topBranch.id)}`,
        actionLabelKey: 'playbook.openNetworkCta'
      });
    }

    const idleCount = params.branches.filter(
      (b) => b.volumeLots <= 0 && b.commissionUsd <= 0
    ).length;
    if (idleCount > 0) {
      score -= SCORE_PENALTY_IDLE;
    }
  } else if (params.tier === PersonaTierEnum.F2) {
    playbook.push({
      id: 'personal-performance',
      severity: InsightSeverity.POSITIVE,
      category: InsightCategory.PERSONAL_PERFORMANCE,
      titleKey: 'insights.personalSummaryTitle',
      summaryKey: 'insights.personalSummaryBody',
      params: {
        commission: params.totalCommission.toFixed(2),
        available: params.availableBalance.toFixed(2),
        ...heldParams(params.heldBalance),
        currency: params.currency
      },
      metricValue: `${params.totalCommission.toFixed(2)} ${params.currency}`,
      href: ROUTES.DASHBOARD.TRADES,
      actionLabelKey: 'playbook.inspectTradesCta'
    });
  }

  if (params.pendingPayout > 0) {
    const lockRatio =
      params.availableBalance > 0
        ? Math.round(
            (params.pendingPayout / (params.availableBalance + params.pendingPayout)) * 100
          )
        : 100;
    if (lockRatio >= 50) score -= SCORE_PENALTY_PENDING_LOCK;
    playbook.push({
      id: 'pending-liquidity',
      severity: lockRatio >= 50 ? InsightSeverity.WARNING : InsightSeverity.INFO,
      category: InsightCategory.WITHDRAWAL_LIQUIDITY,
      titleKey: 'insights.pendingLiquidityTitle',
      summaryKey: 'insights.pendingLiquiditySummary',
      params: {
        pending: params.pendingPayout.toFixed(2),
        available: params.availableBalance.toFixed(2),
        currency: params.currency
      },
      metricValue: `${params.pendingPayout.toFixed(2)} ${params.currency}`,
      href: ROUTES.DASHBOARD.WALLET,
      actionLabelKey: 'playbook.openWalletCta'
    });
  }

  const clampedScore = Math.max(MIN_HEALTH_SCORE, Math.min(MAX_HEALTH_SCORE, score));
  return { playbook: playbook.slice(0, 4), score: clampedScore };
}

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
    tier === PersonaTierEnum.F2 ? 'briefing.headlinePersonal' : 'briefing.headlineDownline';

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
    viewerR2Rate,
    suggestedPrompts:
      tier === PersonaTierEnum.F2 ? [...PERSONAL_PROMPT_PRESETS] : [...DOWNLINE_PROMPT_PRESETS]
  };
}
