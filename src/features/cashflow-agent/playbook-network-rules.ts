import { ROUTES } from '@/config/routes';
import { PersonaTier } from '@/lib/view-persona';
import {
  CONCENTRATION_WARN_PERCENT,
  SCORE_PENALTY_CHURN,
  SCORE_PENALTY_CONCENTRATION,
  SCORE_PENALTY_IDLE
} from './constants';
import { ChurnSignalType, DealEfficiencyFlag, InsightCategory, InsightSeverity } from './enums';
import {
  downlineUnit,
  type PlaybookContext,
  type PlaybookFinding,
  type PlaybookRule
} from './playbook-context';
import { networkNodeHref } from './trade-flow';

export const churnRule: PlaybookRule = ({ tier, churnSignals, currency }) => {
  const cooling = churnSignals.find((signal) => signal.type === ChurnSignalType.COOLING);
  if (!cooling) return null;
  const drop = cooling.dropPercent ?? 0;
  return {
    penalty: SCORE_PENALTY_CHURN,
    item: {
      id: 'churn-cooling',
      severity: InsightSeverity.WARNING,
      category: InsightCategory.CHURN_RISK,
      titleKey: 'insights.churnTitle',
      summaryKey: 'insights.churnSummary',
      params: {
        unit: downlineUnit(tier),
        name: cooling.name,
        drop,
        atRisk: cooling.atRiskUsd.toFixed(2),
        currency
      },
      impactUsd: cooling.atRiskUsd,
      metricValue: `-${drop}%`,
      href: cooling.href,
      branchId: cooling.id,
      branchName: cooling.name,
      actionLabelKey: 'playbook.inspectTradesCta'
    }
  };
};

export const unlinkedRule: PlaybookRule = ({ tier, unlinkedCount }) => {
  if (tier === PersonaTier.F2 || unlinkedCount <= 0) return null;
  return {
    item: {
      id: 'unlinked-pool',
      severity: InsightSeverity.INFO,
      category: InsightCategory.IDLE_NETWORK,
      titleKey: 'insights.unlinkedTitle',
      summaryKey: 'insights.unlinkedSummary',
      params: { count: unlinkedCount },
      metricValue: String(unlinkedCount),
      href: ROUTES.DASHBOARD.NETWORK,
      actionLabelKey: 'playbook.openNetworkCta'
    }
  };
};

export const dealEfficiencyRule: PlaybookRule = ({ tier, branches }) => {
  // Only an F0 sets a rate per branch; an F1 has one rate for everybody
  if (tier !== PersonaTier.F0) return null;
  const overpaid = branches.find((b) => b.efficiencyFlag === DealEfficiencyFlag.HIGH_RATE_LOW_VOL);
  if (!overpaid) return null;
  const rate = overpaid.r1Rate ?? 0;
  return {
    item: {
      id: 'deal-efficiency',
      severity: InsightSeverity.WARNING,
      category: InsightCategory.COMMISSION_SPLIT,
      titleKey: 'insights.dealInefficientTitle',
      summaryKey: 'insights.dealInefficientSummary',
      params: { name: overpaid.name, rate, lots: overpaid.volumeLots.toFixed(2) },
      metricValue: `${rate}% R1`,
      href: networkNodeHref(overpaid.id),
      branchId: overpaid.id,
      branchName: overpaid.name,
      actionLabelKey: 'playbook.adjustDealCta'
    }
  };
};

/** Warns when one branch carries most of the flow, otherwise names the best one. */
export function topBranchRule({
  tier,
  branches,
  currency
}: PlaybookContext): PlaybookFinding | null {
  const top = branches[0];
  if (!top) return null;
  const unit = downlineUnit(tier);
  const target = {
    branchId: top.id,
    branchName: top.name,
    href: networkNodeHref(top.id),
    actionLabelKey: 'playbook.openNetworkCta'
  };

  if (top.sharePercent >= CONCENTRATION_WARN_PERCENT && branches.length > 1) {
    return {
      penalty: SCORE_PENALTY_CONCENTRATION,
      item: {
        ...target,
        id: 'branch-concentration',
        severity: InsightSeverity.WARNING,
        category: InsightCategory.CONCENTRATION,
        titleKey: 'insights.concentrationTitle',
        summaryKey: 'insights.concentrationSummary',
        params: { unit, name: top.name, share: top.sharePercent },
        metricValue: `${top.sharePercent}%`
      }
    };
  }

  if (top.commissionUsd <= 0 && top.volumeLots <= 0) return null;
  const amount = top.commissionUsd.toFixed(2);
  return {
    item: {
      ...target,
      id: 'top-contributor',
      severity: InsightSeverity.POSITIVE,
      category: InsightCategory.COMMISSION_SPLIT,
      titleKey: 'insights.topBranchTitle',
      summaryKey: 'insights.topBranchSummary',
      params: { unit, name: top.name, amount, lots: top.volumeLots.toFixed(2), currency },
      metricValue: `${amount} ${currency}`
    }
  };
}

export const idleBranchRule: PlaybookRule = ({ branches }) =>
  branches.some((b) => b.volumeLots <= 0 && b.commissionUsd <= 0)
    ? { penalty: SCORE_PENALTY_IDLE }
    : null;
