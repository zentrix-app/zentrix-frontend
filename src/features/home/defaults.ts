import type {
  CommissionSummary,
  CommissionSplit,
  F1HomeOverview,
  F2HomeOverview,
  F2RebateSummary,
  F2UnlinkedHomeOverview,
  HomeGreeting,
  HomeOverview,
  TreeStats,
  WalletSummary
} from './types';
import { Weekday } from './enums';
import {
  DEFAULT_CURRENCY,
  DEFAULT_GREETING_NAMES,
  DEFAULT_WALLET_NETWORK,
  EMPTY_SAMPLE_TICKET,
  HOME_CHART_DEFAULTS
} from './constants';

// Indexed by Date#getDay(), so Sunday comes first
const WEEKDAYS: readonly Weekday[] = [
  Weekday.SUN,
  Weekday.MON,
  Weekday.TUE,
  Weekday.WED,
  Weekday.THU,
  Weekday.FRI,
  Weekday.SAT
];
const NO_VALUE_PLACEHOLDER = '—';

const emptySeries = (): number[] => Array<number>(HOME_CHART_DEFAULTS.VOLUME_SERIES_LENGTH).fill(0);

export function createEmptyGreeting(name = 'User'): HomeGreeting {
  const now = new Date();
  const month = now.getMonth() + 1;
  const prevMonth = month === 1 ? 12 : month - 1;
  const day = String(now.getDate()).padStart(2, '0');
  const monthStr = String(month).padStart(2, '0');
  const weekday = WEEKDAYS[now.getDay()];

  return {
    name,
    weekday,
    date: `${day}/${monthStr}`,
    month,
    previousMonth: prevMonth
  };
}

export function createEmptyCommissionSummary(): CommissionSummary {
  return {
    total: 0,
    currency: DEFAULT_CURRENCY,
    changePct: 0,
    today: 0,
    avgPerDay: 0,
    points: []
  };
}

export function createEmptyWalletSummary(): WalletSummary {
  return {
    balance: 0,
    currency: DEFAULT_CURRENCY,
    network: DEFAULT_WALLET_NETWORK,
    processing: 0,
    withdrawnTotal: 0
  };
}

export function createEmptyTreeStats(): TreeStats {
  return {
    volumeLots: 0,
    volumeChangePct: 0,
    volumeSeries: emptySeries(),
    paidTotal: 0,
    paidCurrency: DEFAULT_CURRENCY,
    paidChangePct: 0,
    paidSeries: emptySeries(),
    members: 0,
    f1Count: 0,
    f2Count: 0,
    membersDelta: 0,
    membersSeries: emptySeries()
  };
}

export function createEmptyCommissionSplit(): CommissionSplit {
  return {
    total: 0,
    currency: DEFAULT_CURRENCY,
    sampleTicket: EMPTY_SAMPLE_TICKET,
    you: { amount: 0, pct: 100 },
    f1: { count: 0, amount: 0, pct: 0 },
    f2: { count: 0, amount: 0, pct: 0 }
  };
}

export function createEmptyHomeOverview(name: string = DEFAULT_GREETING_NAMES.F0): HomeOverview {
  return {
    greeting: createEmptyGreeting(name),
    commission: createEmptyCommissionSummary(),
    wallet: createEmptyWalletSummary(),
    stats: createEmptyTreeStats(),
    split: createEmptyCommissionSplit(),
    actions: [],
    topAgents: [],
    activity: []
  };
}

export function createEmptyF1Overview(name: string = DEFAULT_GREETING_NAMES.F1): F1HomeOverview {
  return {
    greeting: createEmptyGreeting(name),
    commission: createEmptyCommissionSummary(),
    wallet: createEmptyWalletSummary(),
    stats: {
      volumeLots: 0,
      volumeChangePct: 0,
      volumeSeries: emptySeries(),
      branchTotal: 0,
      branchChangePct: 0,
      branchSeries: emptySeries(),
      traders: 0,
      tradersActive: 0,
      linkedThisMonth: 0,
      tradersSeries: emptySeries()
    },
    split: {
      total: 0,
      currency: DEFAULT_CURRENCY,
      sampleTicket: EMPTY_SAMPLE_TICKET,
      r2Rate: 50,
      you: { amount: 0, pct: 50 },
      traders: { count: 0, amount: 0, pct: 50 }
    },
    actions: [],
    topTraders: [],
    activity: []
  };
}

export function createEmptyF2Overview(name: string = DEFAULT_GREETING_NAMES.F2): F2HomeOverview {
  const comm = createEmptyCommissionSummary();
  const rebate: F2RebateSummary = {
    ...comm,
    received: 0,
    clawedBack: 0
  };

  return {
    greeting: createEmptyGreeting(name),
    rebate,
    wallet: createEmptyWalletSummary(),
    negativeBalance: null,
    stats: {
      volumeLots: 0,
      volumeChangePct: 0,
      volumeSeries: emptySeries(),
      withdrawnTotal: 0,
      currency: DEFAULT_CURRENCY
    },
    agent: { code: NO_VALUE_PLACEHOLDER, since: NO_VALUE_PLACEHOLDER },
    accounts: [],
    trades: []
  };
}

export function createEmptyF2UnlinkedOverview(
  name: string = DEFAULT_GREETING_NAMES.F2
): F2UnlinkedHomeOverview {
  return {
    greeting: createEmptyGreeting(name),
    volumeLots: 0,
    volumeSeries: emptySeries(),
    rebate: 0,
    available: 0,
    withdrawnTotal: 0,
    currency: DEFAULT_CURRENCY
  };
}
