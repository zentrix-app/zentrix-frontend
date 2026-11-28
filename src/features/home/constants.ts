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
export const DEFAULT_WALLET_NETWORK = 'BSC';
export const DEFAULT_SAMPLE_TICKET = '88812345';
export const EMPTY_SAMPLE_TICKET = '0';
export const DEFAULT_AVATAR_TONE = 1;
export const DEFAULT_R1_RATE_PCT = 70;
export const DEFAULT_R2_RATE_PCT = 40;
export const PERCENT_TOTAL = 100;
export const CENTS_FACTOR = 100;

/** Revenue shares of the F0 split when the backend does not send one. */
export const F0_SPLIT_PCT = { YOU: 30, F1: 40, F2: 30 } as const;

/** Placeholder tenant users used until the session supplies a real user id. */
export const DEMO_TENANT_USER_IDS = {
  F0: '10000000-0000-0000-0000-000000000001',
  F1: '10000000-0000-0000-0000-000000000002',
  F2: '10000000-0000-0000-0000-000000000003',
  F2_UNLINKED: '10000000-0000-0000-0000-000000000004'
} as const;

export const DEFAULT_GREETING_NAMES = {
  F0: 'Master IB',
  F1: 'Sub IB',
  F2: 'Trader'
} as const;

export const HOME_API_BASE_PATH = '/api/wallet';
export const OVERVIEW_ENDPOINT = '/analytics/overview';
export const BALANCES_ENDPOINT = '/balances';
export const OVERVIEW_PARSE_CONTEXT = 'home overview';
export const BALANCES_PARSE_CONTEXT = 'home balances';

/** Mount delay before the commission chart enables crosshair transitions. */
export const CHART_MOUNT_DELAY_MS = 300;
