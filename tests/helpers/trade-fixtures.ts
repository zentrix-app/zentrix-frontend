import { ClawbackReason } from '@/config/constants';
import type {
  BranchTradeDetail,
  OwnTradeDetail,
  TradeDetail,
  TradeRecipient,
  TradeStatus
} from '@/features/trades/types';

export const TRADE_TICKET = '88812345';

export function buildRecipient(overrides: Partial<TradeRecipient> = {}): TradeRecipient {
  return {
    id: 'r-1',
    name: 'Nguyen Van A',
    shortName: 'Van A',
    initials: 'NA',
    avatarTone: 2,
    level: 'F0',
    role: 'self',
    sharePercent: 30,
    original: 120.5,
    clawback: 0,
    ...overrides
  };
}

const BASE_TRADE = {
  ticket: TRADE_TICKET,
  symbol: 'XAUUSD',
  volume: 1.5,
  mt5Account: 'MT5-111',
  broker: 'Acme Broker',
  brokerUrl: 'https://broker.example/trades/88812345',
  currency: 'USD',
  closedAt: '2026-11-07T02:00:00Z',
  statementAt: '2026-11-07T03:00:00Z'
} as const;

export function buildExchangeTrade(overrides: Partial<TradeDetail> = {}): TradeDetail {
  return {
    ...BASE_TRADE,
    scope: 'exchange',
    status: 'settled' as TradeStatus,
    clawback: null,
    commission: 400,
    splitRates: { r1: 70, r2: 50 },
    recipients: [
      buildRecipient(),
      buildRecipient({
        id: 'r-2',
        name: 'Tran Thi Trader',
        shortName: 'Thi Trader',
        initials: 'TT',
        level: 'F1',
        role: 'trader',
        sharePercent: 70,
        original: 279.5
      })
    ],
    ...overrides
  };
}

export function buildOwnTrade(overrides: Partial<OwnTradeDetail> = {}): OwnTradeDetail {
  return {
    ...BASE_TRADE,
    scope: 'own',
    status: 'settled' as TradeStatus,
    clawback: null,
    rebate: 80,
    rebateClawback: 0,
    balanceAfterClawback: 80,
    ...overrides
  };
}

export const SCALPING_CLAWBACK = {
  ratePercent: 25,
  amount: 100,
  reason: ClawbackReason.SCALPING,
  reference: 'CB-1',
  at: '2026-11-08T00:00:00Z'
};

export function buildBranchTrade(overrides: Partial<BranchTradeDetail> = {}): BranchTradeDetail {
  return {
    ...BASE_TRADE,
    scope: 'branch',
    status: 'settled' as TradeStatus,
    clawback: null,
    branchAmount: 280,
    traderRate: 50,
    recipients: [
      buildRecipient({ id: 'r-1', level: 'F1', role: 'self', sharePercent: 50, original: 140 }),
      buildRecipient({
        id: 'r-2',
        name: 'Tran Thi Trader',
        shortName: 'Thi Trader',
        initials: 'TT',
        level: 'F2',
        role: 'trader',
        sharePercent: 50,
        original: 140
      })
    ],
    ...overrides
  };
}
