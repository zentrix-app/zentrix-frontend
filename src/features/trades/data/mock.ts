import type { ViewPersona } from '@/lib/view-persona';
import type { BranchTradeDetail, OwnTradeDetail, TradeDetail, TradeView } from '../api/types';

export const DEFAULT_TRADE_TICKET = '88812345';

// F2 Hùng had 50.00 available when the clawback hit, so it went to −6.00
const TRADER_BALANCE_AFTER_CLAWBACK = -6;

const MOCK_TRADES: Record<string, TradeDetail> = {
  '88812345': {
    scope: 'exchange',
    ticket: '88812345',
    symbol: 'XAUUSD',
    volume: 125,
    mt5Account: '51234567',
    broker: 'Exness',
    brokerUrl: 'https://www.exness.com',
    currency: 'USD',
    status: 'partialClawback',
    closedAt: '2026-11-07T09:00:00+07:00',
    statementAt: '2026-11-08T02:00:00+07:00',
    commission: 1000,
    splitRates: { r1: 70, r2: 40 },
    clawback: {
      ratePercent: 20,
      amount: 200,
      reason: 'scalping',
      reference: 'CB-2026-11-07-88812345',
      at: '2026-11-08T02:05:00+07:00'
    },
    recipients: [
      {
        id: 'agent-minh',
        name: 'Nguyễn Văn Minh',
        shortName: 'Minh',
        initials: 'MN',
        avatarTone: 1,
        level: 'F0',
        role: 'self',
        sharePercent: 30,
        original: 300,
        clawback: 60
      },
      {
        id: 'agent-lan',
        name: 'Trần Thị Lan',
        shortName: 'Lan',
        initials: 'TL',
        avatarTone: 2,
        level: 'F1',
        role: 'agent',
        sharePercent: 42,
        original: 420,
        clawback: 84
      },
      {
        id: 'trader-hung',
        name: 'Lê Văn Hùng',
        shortName: 'Hùng',
        initials: 'VH',
        avatarTone: 3,
        level: 'F2',
        role: 'trader',
        sharePercent: 28,
        original: 280,
        clawback: 56
      }
    ]
  }
};

// Persona → recipient id that persona is in the mock trades
const PERSONA_RECIPIENT: Partial<Record<ViewPersona, string>> = {
  f1: 'agent-lan',
  f2: 'trader-hung'
};

// What the API would return to the F1: branch members only, shares relative to the branch
function toBranchView(trade: TradeDetail, selfId: string): BranchTradeDetail | null {
  const { scope: _scope, commission: _p, splitRates, recipients, clawback, ...base } = trade;
  const branch = recipients.filter((r) => r.level !== 'F0');
  if (!branch.some((r) => r.id === selfId)) return null;
  const branchAmount = branch.reduce((sum, r) => sum + r.original, 0);
  const branchClawback = branch.reduce((sum, r) => sum + r.clawback, 0);
  return {
    ...base,
    scope: 'branch',
    branchAmount,
    traderRate: splitRates.r2,
    clawback: clawback && { ...clawback, amount: branchClawback },
    recipients: branch.map((r) => ({
      ...r,
      role: r.id === selfId ? 'self' : r.role,
      sharePercent: (r.original * 100) / branchAmount
    }))
  };
}

// What the API would return to the F2: own rebate only
function toOwnView(trade: TradeDetail, selfId: string): OwnTradeDetail | null {
  const {
    scope: _scope,
    commission: _p,
    splitRates: _rates,
    recipients,
    clawback,
    ...base
  } = trade;
  const self = recipients.find((r) => r.id === selfId && r.role === 'trader');
  if (!self) return null;
  return {
    ...base,
    scope: 'own',
    rebate: self.original,
    rebateClawback: self.clawback,
    balanceAfterClawback: TRADER_BALANCE_AFTER_CLAWBACK,
    clawback: clawback && { ...clawback, amount: self.clawback }
  };
}

export function getMockTrade(ticket: string, persona: ViewPersona = 'f0'): TradeView | null {
  const trade = MOCK_TRADES[ticket];
  if (!trade) return null;
  if (persona === 'f0') return trade;
  const selfId = (PERSONA_RECIPIENT as Record<string, string | undefined>)[persona];
  if (!selfId) return null;
  return persona === 'f1' ? toBranchView(trade, selfId) : toOwnView(trade, selfId);
}
