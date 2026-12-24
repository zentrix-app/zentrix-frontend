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

export const DEFAULT_CURRENCY = 'USD';
// Shown when no endpoint gives the value
export const MISSING_VALUE = '—';
// Payouts are USDT on BNB Smart Chain (user-spec §5, §6)
export const HOME_PAYOUT_NETWORK = 'USDT · BEP-20';
export const DEFAULT_AVATAR_TONE = 1;
export const DEFAULT_ACTION_ASSET = 'USDT';
export const HOME_RECENT_TRADES_LIMIT = 10;
// Window used to sum the unlinked trader's lots for the current month
export const HOME_MONTH_TRADES_LIMIT = 100;

export enum BackendTradeTypeEnum {
  TRADE = 'TRADE',
  CLAWBACK = 'CLAWBACK'
}

export const HOME_API_BASE_PATH = '/api/wallet';
export const OVERVIEW_ENDPOINT = '/analytics/overview';
export const BALANCES_ENDPOINT = '/balances';
export const TRADES_ENDPOINT = '/trades';
export const OVERVIEW_PARSE_CONTEXT = 'home overview';
export const BALANCES_PARSE_CONTEXT = 'home balances';
export const TRADES_PARSE_CONTEXT = 'home trades';

/** Mount delay before the commission chart enables crosshair transitions. */
export const CHART_MOUNT_DELAY_MS = 300;
