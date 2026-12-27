import { ROUTES } from '@/config/routes';
import { formatAmount } from '@/lib/format-number';
import { CLAWBACK_CRITICAL_PERCENT, PENDING_LOCK_WARN_PERCENT } from './constants';
import { InsightSeverity } from './enums';
import { ALL_CLAWBACKS_HREF, type PlaybookRule } from './playbook-context';

export const negativeBalanceRule: PlaybookRule = ({ availableBalance, currency }) => {
  if (availableBalance >= 0) return null;
  return {
    id: 'negative-balance',
    severity: InsightSeverity.CRITICAL,
    titleKey: 'insights.negativeBalanceTitle',
    summaryKey: 'insights.negativeBalanceSummary',
    params: { amount: formatAmount(Math.abs(availableBalance)), currency },
    href: ALL_CLAWBACKS_HREF
  };
};

export const clawbackRule: PlaybookRule = ({ clawback, currency }) => {
  const { totalLossUsd, ratePercent, affectedTradesCount, bySymbol } = clawback;
  const top = bySymbol[0];
  if (totalLossUsd <= 0 || !top) return null;
  return {
    id: 'clawback-erosion',
    severity:
      ratePercent >= CLAWBACK_CRITICAL_PERCENT ? InsightSeverity.CRITICAL : InsightSeverity.WARNING,
    titleKey: 'insights.clawbackTitle',
    summaryKey: 'insights.clawbackSummary',
    params: {
      amount: formatAmount(totalLossUsd),
      symbol: top.symbol,
      count: affectedTradesCount,
      currency
    },
    href: top.href
  };
};

export const pendingPayoutRule: PlaybookRule = ({ availableBalance, pendingPayout, currency }) => {
  if (pendingPayout <= 0) return null;
  const lockPercent =
    availableBalance > 0 ? (pendingPayout / (availableBalance + pendingPayout)) * 100 : 100;
  return {
    id: 'pending-liquidity',
    severity:
      lockPercent >= PENDING_LOCK_WARN_PERCENT ? InsightSeverity.WARNING : InsightSeverity.INFO,
    titleKey: 'insights.pendingLiquidityTitle',
    summaryKey: 'insights.pendingLiquiditySummary',
    params: { pending: formatAmount(pendingPayout), currency },
    href: ROUTES.DASHBOARD.WALLET
  };
};
