/**
 * Home Feature Constants
 * Conforms to AGENTS.md Rules 10 (Constant Extraction) & 15 (Enum Priority)
 */

export const HOME_PERIODS = {
  WEEK: 'week',
  MONTH: 'month',
  YEAR: 'year'
} as const;

export const HOME_CHART_DEFAULTS = {
  COMMISSION_DEFAULT_MAX: 1000,
  VOLUME_SERIES_LENGTH: 7
} as const;

export const HOME_DEFAULT_CURRENCY = 'USD';
// Payouts are USDT on BNB Smart Chain (user-spec §5, §6)
export const HOME_PAYOUT_NETWORK = 'USDT · BEP-20';
export const HOME_RECENT_TRADES_LIMIT = 10;
// Window used to sum the unlinked trader's lots for the current month
export const HOME_MONTH_TRADES_LIMIT = 100;

export enum BackendTradeTypeEnum {
  TRADE = 'TRADE',
  CLAWBACK = 'CLAWBACK'
}
