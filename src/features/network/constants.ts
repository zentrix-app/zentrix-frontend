/**
 * Network Feature Constants
 * Conforms to AGENTS.md Rules 10 (Constant Extraction) & 15 (Enum Priority)
 */

export const TREE_DIMENSIONS = {
  CHEVRON_CENTER_PX: 18,
  LINE_OFFSET_PX: 17,
  LINE_WIDTH_PX: 2,
  INDENT_CSS_VAR: 'var(--ti)'
} as const;

export const TREE_MODES = {
  NETWORK: 'network',
  BRANCH: 'branch'
} as const;

export const TREE_TIERS = {
  F0: 'F0',
  F1: 'F1',
  F2: 'F2'
} as const;

export const DEFAULT_F0_TENANT_USER_ID = '10000000-0000-0000-0000-000000000001';
export const DEFAULT_F1_TENANT_USER_ID = '10000000-0000-0000-0000-000000000002';

export const DEFAULT_R1_RATE = 70;
export const DEFAULT_R2_RATE = 40;
export const R1_PRESETS: readonly number[] = [60, 65, 70, 75, 80];
export const R2_PRESETS: readonly number[] = [30, 35, 40, 45, 50];

export const ISO_DATE_LENGTH = 10;
export const AVATAR_TONE_COUNT = 5;
export const F1_AVATAR_TONE = 2;
export const UNLINKED_AVATAR_TONE = 4;
export const BRANCH_TRADER_AVATAR_TONE = 3;
export const TRADER_TONE_OFFSET = 2;

export const SHORT_ID_LENGTH = 6;
export const SHORT_EMAIL_ID_LENGTH = 8;

export const FALLBACK_INITIALS = 'ZX';
export const FALLBACK_NETWORK_ROOT_INITIALS = 'MN';
export const FALLBACK_BRANCH_ROOT_INITIALS = 'TL';
export const FALLBACK_TRADER_INITIALS = 'TR';
export const FALLBACK_REFERRAL_CODE = 'LAN2025';
export const FALLBACK_TRADER_ACCOUNT_ID = 1000;
export const FALLBACK_UNLINKED_ACCOUNT_ID = 9999;
export const FALLBACK_BRANCH_ACCOUNT_ID = 8888;
export const ACCOUNT_PREFIX = 'MT5-';
export const AGENT_REFERRAL_PREFIX = 'REF-';
export const AGENT_EMAIL_DOMAIN = 'agent.local';
export const TRADER_EMAIL_DOMAIN = 'trader.local';
export const BRANCH_TRADER_EMAIL_DOMAIN = 'zentrix.local';
export const UNLINKED_EMAIL_PREFIX = 'unlinked-';
export const BRANCH_TRADER_EMAIL_PREFIX = 'trader-';
export const TRADE_ID_PREFIX = 'tr-';
