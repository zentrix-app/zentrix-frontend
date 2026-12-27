/**
 * Trades Feature Constants
 * Conforms to AGENTS.md Rules 10 (Constant Extraction) & 15 (Enum Priority)
 */
import { ViewPersona } from '@/lib/view-persona';
import { RecipientRole, TradeScope, TradeStatus } from './types';

export const DEFAULT_TRADE_TICKET = '88812345';

export const TRADE_CONSTANTS = {
  DEFAULT_PAGE_SIZE: 20,
  LEDGER_PAGE_SIZE: 100,
  DEFAULT_TICKET: DEFAULT_TRADE_TICKET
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
export const TRADE_TYPE_ALL = 'ALL';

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

export const SCOPE_BY_PERSONA: ReadonlyMap<ViewPersona, TradeScope> = new Map([
  [ViewPersona.F0, TradeScope.EXCHANGE],
  [ViewPersona.F1, TradeScope.BRANCH]
]);
// GET /wallet/trades returns the gross rebate to F0, the branch's part to F1 and the own part to F2
export const REBATE_LABEL_KEY: Record<TradeScope, 'rebateGross' | 'rebateBranch' | 'rebate'> = {
  [TradeScope.EXCHANGE]: 'rebateGross',
  [TradeScope.BRANCH]: 'rebateBranch',
  [TradeScope.OWN]: 'rebate'
};
// 0 = all time, as the API takes it
export const EARNINGS_PERIODS = [7, 30, 90, 0] as const;
export const DEFAULT_EARNINGS_DAYS = 30;

export const FALLBACK_TRADE_SCOPE = TradeScope.OWN;

export const TRADER_ROLE = RecipientRole.TRADER;
