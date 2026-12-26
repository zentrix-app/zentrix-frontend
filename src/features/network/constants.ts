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

export const R1_PRESETS: readonly number[] = [60, 65, 70, 75, 80];
export const R2_PRESETS: readonly number[] = [30, 35, 40, 45, 50];

export const ISO_DATE_LENGTH = 10;
export const AVATAR_TONE_COUNT = 5;
export const F1_AVATAR_TONE = 2;
export const UNLINKED_AVATAR_TONE = 4;
export const BRANCH_TRADER_AVATAR_TONE = 3;
export const TRADER_TONE_OFFSET = 2;

export const FALLBACK_INITIALS = 'ZX';
export const FALLBACK_NETWORK_ROOT_INITIALS = 'MN';
export const FALLBACK_BRANCH_ROOT_INITIALS = 'TL';
export const FALLBACK_TRADER_INITIALS = 'TR';
// Shown when the API has no email or trading account
export const MISSING_VALUE = '—';
// Same window as `is_new` in wallet-svc
export const NEW_MEMBER_DAYS = 30;
export const NETWORK_TIME_ZONE = 'Asia/Ho_Chi_Minh';

// F0 figures: phones show two above three, so money and lots get the wide cells
export const NETWORK_PERIOD_GRID =
  'grid-cols-[repeat(auto-fit,minmax(170px,1fr))] max-[700px]:grid-cols-6 max-[700px]:*:col-span-2 max-[700px]:[&>*:nth-child(-n+2)]:col-span-3';
export const NETWORK_PERIOD_CELL = 'pt-2 pb-[18px]';
export const NETWORK_PERIOD_HEADER =
  'flex flex-wrap items-center justify-between gap-x-3 px-6 pt-4 pb-1 text-[12px] max-[700px]:px-3 max-[700px]:py-2.5';

// Five figures: phones show three above two
export const NETWORK_STATS_GRID =
  'grid-cols-[repeat(auto-fit,minmax(170px,1fr))] max-[700px]:grid-cols-6 max-[700px]:*:col-span-2 max-[700px]:[&>*:nth-child(n+4)]:col-span-3';
