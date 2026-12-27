import { ClawbackReason } from '@/config/constants';
import type { PaginationMeta } from '@/lib/services/service-types';
import type { PersonaTier } from '@/lib/view-persona';

export enum TradeStatus {
  SETTLED = 'settled',
  PARTIAL_CLAWBACK = 'partialClawback',
  FULL_CLAWBACK = 'fullClawback'
}

export { ClawbackReason };

// self = the signed-in user; trader = the account that placed the trade
export enum RecipientRole {
  SELF = 'self',
  AGENT = 'agent',
  TRADER = 'trader'
}

// Which slice of the trade the viewer may see: F0 whole payout, F1 own branch, F2 own rebate
export enum TradeScope {
  EXCHANGE = 'exchange',
  BRANCH = 'branch',
  OWN = 'own'
}

export enum ShareState {
  HELD = 'held',
  RELEASED = 'released',
  RECALLED = 'recalled',
  NONE = 'none'
}

// Why a trade paid the viewer nothing
export enum ZeroReason {
  NO_DEAL_R1 = 'no_deal_r1',
  NO_DEAL_R2 = 'no_deal_r2',
  ZERO_RATE = 'zero_rate',
  NOT_LINKED = 'not_linked',
  EARLIER_UPLINE = 'earlier_upline',
  // All an F2 is told about a missing or zero rate
  NO_REBATE = 'no_rebate'
}

export interface OwnShare {
  // Negative on a clawback row
  amount: number;
  recalled: number;
  net: number;
  state: ShareState;
  zeroReason: ZeroReason | null;
  releasedAt: string | null;
}

// Original amounts with the rates stored on the trade; a null rate was not used
export interface TradeSplit {
  total: number;
  r1: number | null;
  branch: number;
  r2: number | null;
  agent: number;
  trader: number;
  // Sent to an F0 only
  master: number | null;
}

// Absent as a whole when the backend is older than these fields
interface OwnShareFields {
  // The role in which the trade paid the viewer
  viewerRole?: PersonaTier;
  mine?: OwnShare;
  // Never set for an F2
  split?: TradeSplit;
  // Set for an F2 only
  perLot?: number | null;
}

export interface TradeRecipient {
  id: string;
  name: string;
  level: string;
  role: RecipientRole;
  // Share of the amount the viewer sees (whole payout for F0, branch for F1), in percent
  sharePercent: number;
  original: number;
  clawback: number;
}

export interface TradeClawback {
  // Null when the backend names no known reason; none is assumed
  reason: ClawbackReason | null;
  at: string;
}

interface TradeBase extends OwnShareFields {
  ticket: string;
  symbol: string;
  volume: number;
  mt5Account: string;
  broker: string;
  currency: string;
  status: TradeStatus;
  closedAt: string;
  statementAt: string;
  clawback: TradeClawback | null;
}

export interface TradeDetail extends TradeBase {
  scope: TradeScope.EXCHANGE;
  commission: number;
  // Find the viewer by role `self`; a trade that paid them nothing has no such row
  recipients: TradeRecipient[];
}

// F1 view: starts at the branch amount, nothing about the upline
export interface BranchTradeDetail extends TradeBase {
  scope: TradeScope.BRANCH;
  branchAmount: number;
  // Find the viewer by role `self`; a trade that paid them nothing has no such row
  recipients: TradeRecipient[];
}

// F2 view: only the trader's own rebate
export interface OwnTradeDetail extends TradeBase {
  scope: TradeScope.OWN;
  rebate: number;
  rebateClawback: number;
  // Available balance right after the clawback hit
  balanceAfterClawback: number;
}

export type TradeView = TradeDetail | BranchTradeDetail | OwnTradeDetail;

// Tenant identity of the signed-in viewer; trades are always fetched in the caller's own scope
export interface TradeViewer {
  tenantId?: string;
  tenantUserId?: string;
}

export enum TradeFetchStatus {
  OK = 'ok',
  NOT_FOUND = 'notFound',
  UNAUTHORIZED = 'unauthorized',
  ERROR = 'error'
}

export type TradeFetchResult =
  | { status: TradeFetchStatus.OK; trade: TradeView }
  | { status: TradeFetchStatus.NOT_FOUND }
  | { status: TradeFetchStatus.UNAUTHORIZED }
  | { status: TradeFetchStatus.ERROR; message: string; statusCode?: number };

export enum TradeTypeFilterEnum {
  // Trades net of their recalls
  TRADE = 'TRADE',
  CLAWBACK = 'CLAWBACK'
}

export enum TradeDateRange {
  TODAY = 'today',
  YESTERDAY = 'yesterday',
  LAST_7_DAYS = '7d',
  LAST_30_DAYS = '30d',
  ALL = 'all',
  CUSTOM = 'custom'
}

export enum TradeMemberTierEnum {
  SELF = 'SELF',
  F1 = 'F1',
  F2 = 'F2',
  UNLINKED = 'UNLINKED'
}

export interface TradeListItem extends OwnShareFields {
  ticket: string;
  symbol: string;
  lots: number;
  type: string;
  rebateUsd: number;
  status: string;
  closeTime: string;
  tradingAccountNumber: string;
  traderId?: string;
  traderName?: string;
  traderTier?: TradeMemberTierEnum;
  agentId?: string;
  agentName?: string;
}

export interface TradeMemberOption {
  id: string;
  name: string;
  tier: TradeMemberTierEnum;
  accountNumber?: string;
  parentAgentId?: string;
  parentAgentName?: string;
}

export interface TradesLedgerFilters {
  traderId: string;
  agentId: string;
  account: string;
  type: TradeTypeFilterEnum;
  query: string;
  range: TradeDateRange;
  // Vietnam days as yyyy-mm-dd, both included; only for a custom range, empty for an open end
  from: string;
  to: string;
}

/** Where the viewer is in the ledger, apart from what is filtered. */
export interface TradesLedgerPosition {
  page?: number;
  size?: number;
  // Trades that closed later are left out, so pages do not shift while new ones arrive
  asOf?: string;
}

export interface TradeListQueryFilters {
  page?: number;
  pageSize?: number;
  type?: TradeTypeFilterEnum;
  traderId?: string;
  // The F1 and its downline's trades since they linked
  agentId?: string;
  // Exact number
  account?: string;
  // Part of a ticket, symbol, account number or trader name
  search?: string;
  // Close time as ISO: from is included, to is not
  from?: string;
  to?: string;
}

export type TradesListFetchResult =
  | { status: TradeFetchStatus.OK; trades: TradeListItem[]; pagination?: PaginationMeta }
  | { status: TradeFetchStatus.UNAUTHORIZED }
  | { status: TradeFetchStatus.ERROR; message: string; statusCode?: number };
