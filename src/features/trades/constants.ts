/**
 * Trades Feature Constants
 * Conforms to AGENTS.md Rules 10 (Constant Extraction) & 15 (Enum Priority)
 */
import { ViewPersona } from '@/lib/view-persona';
import { RecipientRoleEnum, TradeScopeEnum, TradeStatusEnum } from './types';

export const DEFAULT_TRADE_TICKET = '88812345';

export const TRADE_CONSTANTS = {
  DEFAULT_PAGE_SIZE: 10,
  DEFAULT_TICKET: DEFAULT_TRADE_TICKET
} as const;

export const TRADES_API_BASE_PATH = '/api/wallet';

export const DEFAULT_MT5_ACCOUNT = 'MT5-882190';
export const DEFAULT_TRADE_CURRENCY = 'USD';
export const DEFAULT_TRADE_STATUS = TradeStatusEnum.SETTLED;

/** Split rates (percent) applied when the statement omits them */
export const DEFAULT_SPLIT_R1_PERCENT = 70;
export const DEFAULT_SPLIT_R2_PERCENT = 40;
export const DEFAULT_TRADER_RATE_PERCENT = 40;

export const DEFAULT_USER_IDS: Record<ViewPersona, string> = {
  [ViewPersona.F0]: '10000000-0000-0000-0000-000000000001',
  [ViewPersona.F1]: '10000000-0000-0000-0000-000000000002',
  [ViewPersona.F2]: '10000000-0000-0000-0000-000000000003',
  [ViewPersona.F2_UNLINKED]: '10000000-0000-0000-0000-000000000004'
};

export const SCOPE_BY_PERSONA: ReadonlyMap<ViewPersona, TradeScopeEnum> = new Map([
  [ViewPersona.F0, TradeScopeEnum.EXCHANGE],
  [ViewPersona.F1, TradeScopeEnum.BRANCH]
]);
export const FALLBACK_TRADE_SCOPE = TradeScopeEnum.OWN;

export const TRADER_ROLE = RecipientRoleEnum.TRADER;
