/**
 * Exchange Manager Feature Constants
 * Conforms to AGENTS.md Rules 10 (Constant Extraction) & 15 (Enum Priority)
 */

export * from './mock';
export type { ExchangeCard, Period, Tier } from './types';

export const EXCHANGE_CONSTANTS = {
  DEFAULT_PERIOD: 'month' as const,
  ANIMATION_DURATION_MS: 300,
  DEFAULT_TREE_HEIGHT_PX: 500
} as const;
