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
  WalletSummary,
  Weekday
} from './types';

const WEEKDAYS: Weekday[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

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
    currency: 'USD',
    changePct: 0,
    today: 0,
    avgPerDay: 0,
    points: []
  };
}

export function createEmptyWalletSummary(): WalletSummary {
  return {
    balance: 0,
    currency: 'USD',
    network: 'BSC',
    processing: 0,
    withdrawnTotal: 0
  };
}

export function createEmptyTreeStats(): TreeStats {
  return {
    volumeLots: 0,
    volumeChangePct: 0,
    volumeSeries: [0, 0, 0, 0, 0, 0, 0],
    paidTotal: 0,
    paidCurrency: 'USD',
    paidChangePct: 0,
    paidSeries: [0, 0, 0, 0, 0, 0, 0],
    members: 0,
    f1Count: 0,
    f2Count: 0,
    membersDelta: 0,
    membersSeries: [0, 0, 0, 0, 0, 0, 0]
  };
}

export function createEmptyCommissionSplit(): CommissionSplit {
  return {
    total: 0,
    currency: 'USD',
    sampleTicket: '0',
    you: { amount: 0, pct: 100 },
    f1: { count: 0, amount: 0, pct: 0 },
    f2: { count: 0, amount: 0, pct: 0 }
  };
}

export function createEmptyHomeOverview(name = 'Master IB'): HomeOverview {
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

export function createEmptyF1Overview(name = 'Sub IB'): F1HomeOverview {
  return {
    greeting: createEmptyGreeting(name),
    commission: createEmptyCommissionSummary(),
    wallet: createEmptyWalletSummary(),
    stats: {
      volumeLots: 0,
      volumeChangePct: 0,
      volumeSeries: [0, 0, 0, 0, 0, 0, 0],
      branchTotal: 0,
      branchChangePct: 0,
      branchSeries: [0, 0, 0, 0, 0, 0, 0],
      traders: 0,
      tradersActive: 0,
      linkedThisMonth: 0,
      tradersSeries: [0, 0, 0, 0, 0, 0, 0]
    },
    split: {
      total: 0,
      currency: 'USD',
      sampleTicket: '0',
      r2Rate: 50,
      you: { amount: 0, pct: 50 },
      traders: { count: 0, amount: 0, pct: 50 }
    },
    actions: [],
    topTraders: [],
    activity: []
  };
}

export function createEmptyF2Overview(name = 'Trader'): F2HomeOverview {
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
      volumeSeries: [0, 0, 0, 0, 0, 0, 0],
      withdrawnTotal: 0,
      currency: 'USD'
    },
    agent: { code: '—', since: '—' },
    accounts: [],
    trades: []
  };
}

export function createEmptyF2UnlinkedOverview(name = 'Trader'): F2UnlinkedHomeOverview {
  return {
    greeting: createEmptyGreeting(name),
    volumeLots: 0,
    volumeSeries: [0, 0, 0, 0, 0, 0, 0],
    rebate: 0,
    available: 0,
    withdrawnTotal: 0,
    currency: 'USD'
  };
}
