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
