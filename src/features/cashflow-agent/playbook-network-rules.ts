import { ROUTES } from '@/config/routes';
import { formatAmount } from '@/lib/format-number';
import { PersonaTier } from '@/lib/view-persona';
import { CONCENTRATION_WARN_PERCENT } from './constants';
import { ChurnSignalType, DealEfficiencyFlag, InsightSeverity } from './enums';
import { downlineUnit, type PlaybookRule } from './playbook-context';
import { memberHref, networkNodeHref } from './trade-flow';

export const churnRule: PlaybookRule = ({ tier, churnSignals, currency }) => {
  const cooling = churnSignals.find((signal) => signal.type === ChurnSignalType.COOLING);
  if (!cooling) return null;
  return {
    id: 'churn-cooling',
    severity: InsightSeverity.WARNING,
    titleKey: 'insights.churnTitle',
    summaryKey: 'insights.churnSummary',
    params: {
      unit: downlineUnit(tier),
      name: cooling.name,
      atRisk: formatAmount(cooling.atRiskUsd),
      currency
    },
    href: cooling.href,
    branchId: cooling.id
  };
};

export const unlinkedRule: PlaybookRule = ({ tier, unlinkedCount }) => {
  if (tier === PersonaTier.F2 || unlinkedCount <= 0) return null;
  return {
    id: 'unlinked-pool',
    severity: InsightSeverity.INFO,
    titleKey: 'insights.unlinkedTitle',
    summaryKey: 'insights.unlinkedSummary',
    params: { count: unlinkedCount },
    href: ROUTES.DASHBOARD.NETWORK
  };
};

export const dealEfficiencyRule: PlaybookRule = ({ tier, branches }) => {
  // Only an F0 sets a rate per branch; an F1 has one rate for everybody
  if (tier !== PersonaTier.F0) return null;
  const overpaid = branches.find((b) => b.efficiencyFlag === DealEfficiencyFlag.HIGH_RATE_LOW_VOL);
  if (!overpaid) return null;
  return {
    id: 'deal-efficiency',
    severity: InsightSeverity.WARNING,
    titleKey: 'insights.dealInefficientTitle',
    summaryKey: 'insights.dealInefficientSummary',
    params: {
      name: overpaid.name,
      rate: overpaid.r1Rate ?? 0,
      lots: formatAmount(overpaid.volumeLots)
    },
    href: networkNodeHref(overpaid.id),
    branchId: overpaid.id
  };
};

/** Warns when one branch carries most of the flow. */
export const concentrationRule: PlaybookRule = ({ tier, branches }) => {
  const top = branches[0];
  if (!top || branches.length < 2 || top.sharePercent < CONCENTRATION_WARN_PERCENT) return null;
  return {
    id: 'branch-concentration',
    severity: InsightSeverity.WARNING,
    titleKey: 'insights.concentrationTitle',
    summaryKey: 'insights.concentrationSummary',
    params: { unit: downlineUnit(tier), name: top.name },
    href: memberHref(tier, top.id),
    branchId: top.id
  };
};
