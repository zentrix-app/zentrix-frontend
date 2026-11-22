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
