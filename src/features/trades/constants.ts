/**
 * Trades Feature Constants
 * Conforms to AGENTS.md Rules 10 (Constant Extraction) & 15 (Enum Priority)
 */
import type { ZTone } from '@/components/zentrix/primitives';
import { ViewPersona } from '@/lib/view-persona';
import { RecipientRole, ShareState, TradeScope, TradeStatus } from './types';

export const TRADE_CONSTANTS = {
  DEFAULT_PAGE_SIZE: 20,
  LEDGER_PAGE_SIZE: 100
} as const;

export const TRADE_QUERY_KEYS = {
  TRADER_ID: 'traderId',
  AGENT_ID: 'agentId',
  ACCOUNT: 'account',
  TYPE: 'type',
  QUERY: 'q',
  RANGE: 'range',
  FROM: 'from',
  TO: 'to',
  PAGE: 'page',
  SIZE: 'size',
  AS_OF: 'asOf'
} as const;

// The first one is the default; the backend allows 100 at most
export const TRADE_PAGE_SIZES: readonly number[] = [20, 50, 100];

export const TRADE_FILTER_ALL = 'ALL';
export const SELF_MEMBER_ID = 'self';

export const TRADE_TYPE_CLAWBACK = 'CLAWBACK';

// wallet-svc transaction statuses whose commission is not posted yet
export const UNSETTLED_LABEL_KEY: ReadonlyMap<string, 'rebatePending' | 'rebateFailed'> = new Map([
  ['PENDING', 'rebatePending'],
  ['FAILED', 'rebateFailed']
] as const);

export const TRADES_API_BASE_PATH = '/api/wallet';

// Shown when the statement has no trading account
export const NO_ACCOUNT_PLACEHOLDER = '—';
export const DEFAULT_TRADE_CURRENCY = 'USD';
export const DEFAULT_TRADE_STATUS = TradeStatus.SETTLED;

export const TRADE_STATUS_TONE: Record<TradeStatus, ZTone> = {
  [TradeStatus.SETTLED]: 'up',
  [TradeStatus.WAITING]: 'neu',
  [TradeStatus.PARTIAL_CLAWBACK]: 'warn',
  [TradeStatus.FULL_CLAWBACK]: 'down'
};

export const SHARE_STATE_TONE: Record<ShareState, ZTone> = {
  [ShareState.HELD]: 'info',
  [ShareState.RELEASED]: 'up',
  [ShareState.RECALLED]: 'down',
  [ShareState.NONE]: 'neu'
};

export const SCOPE_BY_PERSONA: ReadonlyMap<ViewPersona, TradeScope> = new Map([
  [ViewPersona.F0, TradeScope.EXCHANGE],
  [ViewPersona.F1, TradeScope.BRANCH]
]);
// What `rebateUsd` of a trade holds: the rebate to share for F0, the branch's part for F1, F2's own part
export const REBATE_LABEL_KEY: Record<TradeScope, 'rebateToShare' | 'rebateBranch' | 'rebate'> = {
  [TradeScope.EXCHANGE]: 'rebateToShare',
  [TradeScope.BRANCH]: 'rebateBranch',
  [TradeScope.OWN]: 'rebate'
};
export const FALLBACK_TRADE_SCOPE = TradeScope.OWN;

export const TRADER_ROLE = RecipientRole.TRADER;
