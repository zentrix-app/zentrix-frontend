import type { BranchOverview, BranchTrader, NetworkTrader } from '../api/types';
import { lanAgent, PAID_PER_LOT } from './mock';

// Only this trader has a mock trade detail page
const TRADE_LINKED_ID = 't-hung';

function toCents(value: number): number {
  return Math.round(value * 100);
}

// Same people and numbers the F0 sees under Lan, seen from Lan's side
function toBranchTrader(trader: NetworkTrader, r1: number): BranchTrader {
  const branchReceived = toCents((trader.lots * PAID_PER_LOT * r1) / 100);
  const traderReceived = toCents(trader.received);
  return {
    id: trader.id,
    name: trader.name,
    initials: trader.initials,
    tone: trader.tone,
    lots: trader.lots,
    branchReceived: branchReceived / 100,
    traderReceived: traderReceived / 100,
    youKeep: (branchReceived - traderReceived) / 100,
    hasTrades: trader.lots > 0,
    isNew: trader.isNew,
    tradeId: trader.id === TRADE_LINKED_ID ? trader.tradeId : null,
    email: trader.email,
    account: trader.account
  };
}

function sum(traders: BranchTrader[], pick: (trader: BranchTrader) => number): number {
  return traders.reduce((total, trader) => total + toCents(pick(trader)), 0) / 100;
}

const traders = lanAgent.traders.map((trader) => toBranchTrader(trader, lanAgent.r1 ?? 0));
const monthLots = sum(traders, (trader) => trader.lots);
const branchReceived = sum(traders, (trader) => trader.branchReceived);
const youKeep = sum(traders, (trader) => trader.youKeep);

// F1 Trần Thị Lan on Exness, November
export const branchMock: BranchOverview = {
  stats: {
    traders: traders.length,
    activeTraders: traders.filter((trader) => trader.hasTrades).length,
    monthLots,
    branchReceived,
    youKeep
  },
  root: {
    initials: lanAgent.initials,
    code: lanAgent.code,
    lots: monthLots,
    branchReceived,
    youKeep
  },
  traders,
  r2: lanAgent.r2,
  draftR2: 45,
  r2Presets: [35, 40, 45, 50],
  history: [{ rate: 40, from: '2026-10-03', to: null }],
  referral: {
    code: lanAgent.code,
    linkedThisMonth: 3
  }
};
