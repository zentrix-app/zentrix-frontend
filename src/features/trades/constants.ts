/**
 * Trades Feature Constants
 * Conforms to AGENTS.md Rules 10 (Constant Extraction) & 15 (Enum Priority)
 */
import { ViewPersona } from '@/lib/view-persona';
import { RecipientRoleEnum, TradeScopeEnum, TradeStatusEnum } from './types';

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
  PAGE: 'page'
} as const;

export const TRADE_FILTER_ALL = 'ALL';
export const SELF_MEMBER_ID = 'self';

export const TRADE_TYPE_CLAWBACK = 'CLAWBACK';

// wallet-svc transaction statuses whose commission is not posted yet
const UNSETTLED_LABEL_KEY: ReadonlyMap<string, 'rebatePending' | 'rebateFailed'> = new Map([
  ['PENDING', 'rebatePending'],
  ['FAILED', 'rebateFailed']
] as const);

/** Label of a trade that is not split yet: F1 and F2 then get a 0 that is not a real amount. */
export const unsettledLabelKey = (trade: { rebateUsd: number; status: string }) =>
  trade.rebateUsd === 0 ? UNSETTLED_LABEL_KEY.get(trade.status.toUpperCase()) : undefined;

export const TRADES_API_BASE_PATH = '/api/wallet';

// Shown when the statement has no trading account
export const NO_ACCOUNT_PLACEHOLDER = '—';
export const DEFAULT_TRADE_CURRENCY = 'USD';
export const DEFAULT_TRADE_STATUS = TradeStatusEnum.SETTLED;

export const SCOPE_BY_PERSONA: ReadonlyMap<ViewPersona, TradeScopeEnum> = new Map([
  [ViewPersona.F0, TradeScopeEnum.EXCHANGE],
  [ViewPersona.F1, TradeScopeEnum.BRANCH]
]);
// GET /wallet/trades returns the gross rebate to F0, the branch's part to F1 and the own part to F2
export const REBATE_LABEL_KEY: Record<TradeScopeEnum, 'rebateGross' | 'rebateBranch' | 'rebate'> = {
  [TradeScopeEnum.EXCHANGE]: 'rebateGross',
  [TradeScopeEnum.BRANCH]: 'rebateBranch',
  [TradeScopeEnum.OWN]: 'rebate'
};
export const FALLBACK_TRADE_SCOPE = TradeScopeEnum.OWN;

export const TRADER_ROLE = RecipientRoleEnum.TRADER;
