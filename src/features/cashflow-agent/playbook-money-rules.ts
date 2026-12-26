import { ROUTES } from '@/config/routes';
import { tradesHref } from '@/features/trades/links';
import { PersonaTier } from '@/lib/view-persona';
import {
  CLAWBACK_CRITICAL_PERCENT,
  CLAWBACK_WARN_PERCENT,
  PENDING_LOCK_WARN_PERCENT,
  SCORE_PENALTY_CLAWBACK_HIGH,
  SCORE_PENALTY_NEGATIVE_BALANCE,
  SCORE_PENALTY_PENDING_LOCK
} from './constants';
import { InsightCategory, InsightSeverity } from './enums';
import { ALL_CLAWBACKS_HREF, heldParams, type PlaybookRule } from './playbook-context';

export const negativeBalanceRule: PlaybookRule = ({ availableBalance, currency }) => {
  if (availableBalance >= 0) return null;
  const owed = Math.abs(availableBalance);
  return {
    penalty: SCORE_PENALTY_NEGATIVE_BALANCE,
    item: {
      id: 'negative-balance',
      severity: InsightSeverity.CRITICAL,
      category: InsightCategory.NEGATIVE_BALANCE,
      titleKey: 'insights.negativeBalanceTitle',
      summaryKey: 'insights.negativeBalanceSummary',
      params: { amount: owed.toFixed(2), currency },
      impactUsd: owed,
      metricValue: `${availableBalance.toFixed(2)} ${currency}`,
      href: ALL_CLAWBACKS_HREF,
      actionLabelKey: 'playbook.auditClawbackCta'
    }
  };
};

export const clawbackRule: PlaybookRule = ({ clawback, currency }) => {
  const { totalLossUsd, ratePercent, affectedTradesCount, bySymbol } = clawback;
  if (totalLossUsd <= 0) return null;
  const amount = totalLossUsd.toFixed(2);
  return {
    penalty: ratePercent >= CLAWBACK_WARN_PERCENT ? SCORE_PENALTY_CLAWBACK_HIGH : 0,
    item: {
      id: 'clawback-erosion',
      severity:
        ratePercent >= CLAWBACK_CRITICAL_PERCENT
          ? InsightSeverity.CRITICAL
          : InsightSeverity.WARNING,
      category: InsightCategory.CLAWBACK_EROSION,
      titleKey: 'insights.clawbackTitle',
      summaryKey: 'insights.clawbackSummary',
      params: {
        amount,
        rate: ratePercent,
        symbol: bySymbol[0]?.symbol ?? 'ALL',
        count: affectedTradesCount,
        currency
      },
      impactUsd: totalLossUsd,
      metricValue: `-${amount} ${currency}`,
      href: bySymbol[0]?.href ?? ALL_CLAWBACKS_HREF,
      actionLabelKey: 'playbook.auditClawbackCta'
    }
  };
};

export const personalSummaryRule: PlaybookRule = ({
  tier,
  totalCommission,
  availableBalance,
  heldBalance,
  currency
}) => {
  if (tier !== PersonaTier.F2) return null;
  const commission = totalCommission.toFixed(2);
  return {
    item: {
      id: 'personal-performance',
      severity: InsightSeverity.POSITIVE,
      category: InsightCategory.PERSONAL_PERFORMANCE,
      titleKey: 'insights.personalSummaryTitle',
      summaryKey: 'insights.personalSummaryBody',
      params: {
        commission,
        available: availableBalance.toFixed(2),
        ...heldParams(heldBalance),
        currency
      },
      metricValue: `${commission} ${currency}`,
      href: tradesHref(),
      actionLabelKey: 'playbook.inspectTradesCta'
    }
  };
};

export const pendingPayoutRule: PlaybookRule = ({ availableBalance, pendingPayout, currency }) => {
  if (pendingPayout <= 0) return null;
  const lockPercent =
    availableBalance > 0
      ? Math.round((pendingPayout / (availableBalance + pendingPayout)) * 100)
      : 100;
  const isLocked = lockPercent >= PENDING_LOCK_WARN_PERCENT;
  const pending = pendingPayout.toFixed(2);
  return {
    penalty: isLocked ? SCORE_PENALTY_PENDING_LOCK : 0,
    item: {
      id: 'pending-liquidity',
      severity: isLocked ? InsightSeverity.WARNING : InsightSeverity.INFO,
      category: InsightCategory.WITHDRAWAL_LIQUIDITY,
      titleKey: 'insights.pendingLiquidityTitle',
      summaryKey: 'insights.pendingLiquiditySummary',
      params: { pending, available: availableBalance.toFixed(2), currency },
      metricValue: `${pending} ${currency}`,
      href: ROUTES.DASHBOARD.WALLET,
      actionLabelKey: 'playbook.openWalletCta'
    }
  };
};
