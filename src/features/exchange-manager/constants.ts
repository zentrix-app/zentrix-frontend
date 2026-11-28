/**
 * Exchange Manager Feature Constants
 * Conforms to AGENTS.md Rules 10 (Constant Extraction) & 15 (Enum Priority)
 */

import { ExchangeCardStatus, Period, Tier } from './types';

export type { ExchangeCard, Period, Tier } from './types';

export const EXCHANGE_CONSTANTS = {
  DEFAULT_PERIOD: 'month' as const,
  ANIMATION_DURATION_MS: 300,
  DEFAULT_TREE_HEIGHT_PX: 500
} as const;

export const DEFAULT_QUERY_PERIOD = Period.DAY;
export const DEFAULT_TRANSACTIONS_PAGE = 1;
export const EXCHANGE_TRANSACTIONS_PAGE_SIZE = 50;

export const WALLET_ENDPOINTS = {
  TREE: '/api/wallet/tree',
  ANALYTICS_OVERVIEW: '/api/wallet/analytics/overview',
  TRADES: '/api/wallet/trades'
} as const;

export const LEGACY_ENDPOINTS = {
  TREE: '/users/tree'
} as const;

export const DEFAULT_TRADER_LABEL = 'Trader';
export const TRANSACTION_ID_PREFIX = 'TX-';
export const MONTHS_PER_QUARTER = 3;
export const ISO_DATE_LENGTH = 10;

export const METRICS_LABEL = {
  OVERVIEW: 'Total Volume & Commission'
} as const;

export const BROKER_CARD_DEFAULTS = {
  BG_COLOR: 'from-primary/10 to-primary/5',
  ACCENT_COLOR: 'text-primary border-primary/30 shadow-primary/10',
  // Broker API has no account count, weekly volume or commission yet
  ACCOUNTS_COUNT: null,
  VOLUME_WEEKLY: '—',
  COMMISSION_RATE: '—'
} as const;

export const BROKER_CARD_STATUS_BY_ACTIVE = new Map<boolean, ExchangeCardStatus>([
  [true, ExchangeCardStatus.ACTIVE],
  [false, ExchangeCardStatus.NONE]
]);

export const TIER_BY_VALUE: ReadonlyMap<string, Tier> = new Map(
  Object.values(Tier).map((tier) => [tier, tier])
);

export const TIER_LABELS: ReadonlyMap<Tier, string> = new Map([
  [Tier.F0, 'MASTER IB (F0)'],
  [Tier.F1, 'SUB-IB (F1)'],
  [Tier.F2, 'TRADER (F2)']
]);

/** Tier directly below each tier in the affiliate hierarchy. */
export const CHILD_TIER_BY_TIER: ReadonlyMap<Tier, Tier> = new Map([
  [Tier.F0, Tier.F1],
  [Tier.F1, Tier.F2],
  [Tier.F2, Tier.F2]
]);

export const REALTIME_THROTTLE_MS = 250;
export const REALTIME_MAX_ITEMS = 50;

export const NODE_ID_SEPARATOR = '-';
export const DEFAULT_NODE_ID_SUFFIX = 'Local';
export const PLACEHOLDER_EMAIL = '—';

export const LIVE_TRANSACTION_PREFIX = 'TX-LIVE';

// Simulated feed fabricates trades, so it is never offered in production builds
export const TRANSACTION_SIMULATOR_ENABLED = process.env.NODE_ENV !== 'production';

export const TRANSACTION_SIMULATION = {
  INTERVAL_MS: 1500,
  MIN_LOTS: 0.01,
  LOTS_SPREAD: 5,
  REBATE_PER_LOT: 8,
  ID_MIN: 1000,
  ID_SPREAD: 9000,
  FALLBACK_USER_ID: 'F2-LIVE',
  TIME_LOCALE: 'vi-VN',
  QUARTER: 'Q2',
  MONTH: 'May',
  YEAR: 2026,
  TRADERS: ['Demo Trader A (SIM-1001)', 'Demo Trader B (SIM-1002)', 'Demo Trader C (SIM-1003)']
} as const;

export const TRANSACTION_SKELETON_ROWS = 5;

export const PERIOD_FILTERS: ReadonlyArray<{ value: Period; labelKey: string }> = [
  { value: Period.DAY, labelKey: 'filterDay' },
  { value: Period.MONTH, labelKey: 'filterMonth' },
  { value: Period.QUARTER, labelKey: 'filterQuarter' },
  { value: Period.YEAR, labelKey: 'filterYear' }
];
