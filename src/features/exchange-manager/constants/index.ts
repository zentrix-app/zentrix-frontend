// ============================================================
// ZENTRIX CRM - Exchange Manager Feature Constants & Mock Data
// ============================================================

// ---------- Shared Types ----------

export type Tier = 'F0' | 'F1' | 'F2';
export type Period = 'day' | 'month' | 'quarter' | 'year';

export interface TreeNode {
  id: string;
  type: Tier;
  label: string;
  volume: number;
  parentId?: string;
}

export interface TreeResponse {
  nodes: TreeNode[];
  edges: { id: string; source: string; target: string }[];
}

export interface ExchangeSummary {
  id: string;
  name: string;
  tier: Tier;
  summary: {
    totalVolume: number;
    totalRebate: number;
    memberCount: { f1: number; f2: number };
  };
}

export interface StatsData {
  volume: number;
  rebate: number;
  label: string;
}

export interface ChartDataPoint {
  name: string;
  volume: number;
  profit: number;
}

export interface Transaction {
  id: string;
  userId: string;
  userLabel: string;
  volume: number;
  rebate: number;
  createdAt: string;
  quarter: string;
  month: string;
  year: number;
}

export interface MetricsResponse {
  stats: StatsData;
  chart: ChartDataPoint[];
}

export interface TransactionsResponse {
  transactions: Transaction[];
  chart: ChartDataPoint[];
}

// ---------- Exchange Card Display Data ----------

export interface ExchangeCard {
  id: string;
  name: string;
  logo: string;
  bgColor: string;
  accentColor: string;
  status: 'active' | 'pending' | 'rejected' | 'none';
  accountsCount: number;
  volumeWeekly: string;
  commissionRate: string;
}

export const EXCHANGES_CARDS: ExchangeCard[] = [
  {
    id: 'binance',
    name: 'Binance',
    logo: 'B',
    bgColor: 'from-amber-500/10 to-amber-600/5',
    accentColor: 'text-[#F3BA2F] border-[#F3BA2F]/30 shadow-[#F3BA2F]/10',
    status: 'active',
    accountsCount: 26,
    volumeWeekly: '$1,420,500',
    commissionRate: '50%'
  },
  {
    id: 'bybit',
    name: 'Bybit',
    logo: 'BY',
    bgColor: 'from-orange-500/10 to-orange-600/5',
    accentColor: 'text-[#FF9900] border-[#FF9900]/30 shadow-[#FF9900]/10',
    status: 'active',
    accountsCount: 16,
    volumeWeekly: '$965,200',
    commissionRate: '45%'
  },
  {
    id: 'okx',
    name: 'OKX',
    logo: 'OK',
    bgColor: 'from-sky-500/10 to-sky-600/5',
    accentColor: 'text-[#38BDF8] border-[#38BDF8]/30 shadow-[#38BDF8]/10',
    status: 'active',
    accountsCount: 8,
    volumeWeekly: '$540,800',
    commissionRate: '40%'
  },
  {
    id: 'bingx',
    name: 'BingX',
    logo: 'BX',
    bgColor: 'from-indigo-500/10 to-indigo-600/5',
    accentColor: 'text-[#6366F1] border-[#6366F1]/30 shadow-[#6366F1]/10',
    status: 'active',
    accountsCount: 5,
    volumeWeekly: '$285,450',
    commissionRate: '45%'
  },
  {
    id: 'exness',
    name: 'Exness',
    logo: 'EX',
    bgColor: 'from-emerald-500/10 to-emerald-600/5',
    accentColor: 'text-[#10B981] border-[#10B981]/30 shadow-[#10B981]/10',
    status: 'active',
    accountsCount: 3,
    volumeWeekly: '$217,000',
    commissionRate: '45%'
  },
  {
    id: 'hfm',
    name: 'HFM',
    logo: 'H',
    bgColor: 'from-red-500/10 to-red-600/5',
    accentColor: 'text-red-500 border-red-500/30 shadow-red-500/10',
    status: 'active',
    accountsCount: 1,
    volumeWeekly: '$420,000',
    commissionRate: '40%'
  },
  {
    id: 'vantage',
    name: 'Vantage',
    logo: 'V',
    bgColor: 'from-blue-500/10 to-blue-600/5',
    accentColor: 'text-blue-500 border-blue-500/30 shadow-blue-500/10',
    status: 'pending',
    accountsCount: 0,
    volumeWeekly: '$0',
    commissionRate: '35%'
  },
  {
    id: 'xm',
    name: 'XM Global',
    logo: 'X',
    bgColor: 'from-purple-500/10 to-purple-600/5',
    accentColor: 'text-purple-500 border-purple-500/30 shadow-purple-500/10',
    status: 'none',
    accountsCount: 0,
    volumeWeekly: '$0',
    commissionRate: '42%'
  }
];

// ---------- Exchanges ----------

export const EXCHANGES: ExchangeSummary[] = [
  {
    id: 'binance',
    name: 'Binance',
    tier: 'F0',
    summary: {
      totalVolume: 1245600,
      totalRebate: 24500,
      memberCount: { f1: 3, f2: 12 }
    }
  },
  {
    id: 'bybit',
    name: 'Bybit',
    tier: 'F1',
    summary: {
      totalVolume: 500000,
      totalRebate: 7500,
      memberCount: { f1: 1, f2: 4 }
    }
  },
  {
    id: 'okx',
    name: 'OKX',
    tier: 'F2',
    summary: {
      totalVolume: 165000,
      totalRebate: 1650,
      memberCount: { f1: 0, f2: 1 }
    }
  }
];

// ---------- F0 Tree Data ----------

export const F0_TREE: TreeResponse = {
  nodes: [
    { id: 'F0', type: 'F0', label: 'Tổng Đại Lý', volume: 845200 },
    { id: 'F1-X', type: 'F1', label: 'Đại lý F1-X', volume: 500000, parentId: 'F0' },
    { id: 'F1-Y', type: 'F1', label: 'Đại lý F1-Y', volume: 420000, parentId: 'F0' },
    { id: 'F1-Z', type: 'F1', label: 'Đại lý F1-Z', volume: 325600, parentId: 'F0' },
    { id: 'F2-A', type: 'F2', label: 'Trader F2-A', volume: 210000, parentId: 'F1-X' },
    { id: 'F2-B', type: 'F2', label: 'Trader F2-B', volume: 235000, parentId: 'F1-X' },
    { id: 'F2-C', type: 'F2', label: 'Trader F2-C', volume: 55000, parentId: 'F1-X' },
    { id: 'F2-D', type: 'F2', label: 'Trader F2-D', volume: 180000, parentId: 'F1-Y' },
    { id: 'F2-E', type: 'F2', label: 'Trader F2-E', volume: 140000, parentId: 'F1-Y' },
    { id: 'F2-I', type: 'F2', label: 'Trader F2-I', volume: 90000, parentId: 'F1-Y' },
    { id: 'F2-J', type: 'F2', label: 'Trader F2-J', volume: 110000, parentId: 'F1-Y' },
    { id: 'F2-F', type: 'F2', label: 'Trader F2-F', volume: 100000, parentId: 'F1-Z' },
    { id: 'F2-G', type: 'F2', label: 'Trader F2-G', volume: 80000, parentId: 'F1-Z' },
    { id: 'F2-H', type: 'F2', label: 'Trader F2-H', volume: 145600, parentId: 'F1-Z' }
  ],
  edges: [
    { id: 'e-F0-F1-X', source: 'F0', target: 'F1-X' },
    { id: 'e-F0-F1-Y', source: 'F0', target: 'F1-Y' },
    { id: 'e-F0-F1-Z', source: 'F0', target: 'F1-Z' },
    { id: 'e-F1-X-F2-A', source: 'F1-X', target: 'F2-A' },
    { id: 'e-F1-X-F2-B', source: 'F1-X', target: 'F2-B' },
    { id: 'e-F1-X-F2-C', source: 'F1-X', target: 'F2-C' },
    { id: 'e-F1-Y-F2-D', source: 'F1-Y', target: 'F2-D' },
    { id: 'e-F1-Y-F2-E', source: 'F1-Y', target: 'F2-E' },
    { id: 'e-F1-Y-F2-I', source: 'F1-Y', target: 'F2-I' },
    { id: 'e-F1-Y-F2-J', source: 'F1-Y', target: 'F2-J' },
    { id: 'e-F1-Z-F2-F', source: 'F1-Z', target: 'F2-F' },
    { id: 'e-F1-Z-F2-G', source: 'F1-Z', target: 'F2-G' },
    { id: 'e-F1-Z-F2-H', source: 'F1-Z', target: 'F2-H' }
  ]
};

// ---------- F1 Tree Data (F0 hidden) ----------

export const F1_TREE: TreeResponse = {
  nodes: [
    { id: 'F1', type: 'F1', label: 'Đại lý F1 (bạn)', volume: 500000 },
    { id: 'F2-A', type: 'F2', label: 'Trader F2-A', volume: 210000, parentId: 'F1' },
    { id: 'F2-B', type: 'F2', label: 'Trader F2-B', volume: 235000, parentId: 'F1' },
    { id: 'F2-C', type: 'F2', label: 'Trader F2-C', volume: 55000, parentId: 'F1' }
  ],
  edges: [
    { id: 'e-F1-F2-A', source: 'F1', target: 'F2-A' },
    { id: 'e-F1-F2-B', source: 'F1', target: 'F2-B' },
    { id: 'e-F1-F2-C', source: 'F1', target: 'F2-C' }
  ]
};

// ---------- Transactions ----------

export const TRANSACTIONS: Transaction[] = [
  {
    id: 'TX-101',
    userId: 'F2-A',
    userLabel: 'Trader F2-A',
    volume: 120000,
    rebate: 1200,
    createdAt: '2026-05-30',
    quarter: 'Q2',
    month: 'May',
    year: 2026
  },
  {
    id: 'TX-102',
    userId: 'F2-B',
    userLabel: 'Trader F2-B',
    volume: 85000,
    rebate: 850,
    createdAt: '2026-05-29',
    quarter: 'Q2',
    month: 'May',
    year: 2026
  },
  {
    id: 'TX-103',
    userId: 'F2-C',
    userLabel: 'Trader F2-C',
    volume: 240000,
    rebate: 2400,
    createdAt: '2026-05-28',
    quarter: 'Q2',
    month: 'May',
    year: 2026
  },
  {
    id: 'TX-104',
    userId: 'F1-X',
    userLabel: 'Đại lý F1-X',
    volume: 500000,
    rebate: 5000,
    createdAt: '2026-05-27',
    quarter: 'Q2',
    month: 'May',
    year: 2026
  },
  {
    id: 'TX-105',
    userId: 'F2-A',
    userLabel: 'Trader F2-A',
    volume: 45000,
    rebate: 450,
    createdAt: '2026-05-26',
    quarter: 'Q2',
    month: 'May',
    year: 2026
  },
  {
    id: 'TX-106',
    userId: 'F2-D',
    userLabel: 'Trader F2-D',
    volume: 310000,
    rebate: 3100,
    createdAt: '2026-04-15',
    quarter: 'Q2',
    month: 'Apr',
    year: 2026
  },
  {
    id: 'TX-107',
    userId: 'F2-B',
    userLabel: 'Trader F2-B',
    volume: 150000,
    rebate: 1500,
    createdAt: '2026-03-10',
    quarter: 'Q1',
    month: 'Mar',
    year: 2026
  },
  {
    id: 'TX-108',
    userId: 'F1-Y',
    userLabel: 'Đại lý F1-Y',
    volume: 420000,
    rebate: 4200,
    createdAt: '2026-03-05',
    quarter: 'Q1',
    month: 'Mar',
    year: 2026
  },
  {
    id: 'TX-109',
    userId: 'F2-E',
    userLabel: 'Trader F2-E',
    volume: 140000,
    rebate: 1400,
    createdAt: '2026-02-20',
    quarter: 'Q1',
    month: 'Feb',
    year: 2026
  },
  {
    id: 'TX-110',
    userId: 'F1-Z',
    userLabel: 'Đại lý F1-Z',
    volume: 325600,
    rebate: 3256,
    createdAt: '2026-01-15',
    quarter: 'Q1',
    month: 'Jan',
    year: 2026
  },
  {
    id: 'TX-111',
    userId: 'F2-F',
    userLabel: 'Trader F2-F',
    volume: 100000,
    rebate: 1000,
    createdAt: '2026-01-10',
    quarter: 'Q1',
    month: 'Jan',
    year: 2026
  },
  {
    id: 'TX-112',
    userId: 'F2-G',
    userLabel: 'Trader F2-G',
    volume: 80000,
    rebate: 800,
    createdAt: '2026-01-05',
    quarter: 'Q1',
    month: 'Jan',
    year: 2026
  }
];

// ---------- Chart Data by Period ----------

export const CHART_DATA: Record<Period, ChartDataPoint[]> = {
  day: [
    { name: '00:00', volume: 14000, profit: 140 },
    { name: '04:00', volume: 8000, profit: 80 },
    { name: '08:00', volume: 22000, profit: 220 },
    { name: '12:00', volume: 31000, profit: 310 },
    { name: '16:00', volume: 28000, profit: 280 },
    { name: '20:00', volume: 19000, profit: 190 },
    { name: '24:00', volume: 12000, profit: 120 }
  ],
  month: [
    { name: 'W1', volume: 140000, profit: 1400 },
    { name: 'W2', volume: 180000, profit: 1800 },
    { name: 'W3', volume: 220000, profit: 2200 },
    { name: 'W4', volume: 260000, profit: 2600 }
  ],
  quarter: [
    { name: 'Jan', volume: 540000, profit: 5400 },
    { name: 'Feb', volume: 320000, profit: 3200 },
    { name: 'Mar', volume: 710000, profit: 7100 }
  ],
  year: [
    { name: 'Q1', volume: 1570000, profit: 15700 },
    { name: 'Q2', volume: 1245600, profit: 12456 },
    { name: 'Q3', volume: 0, profit: 0 },
    { name: 'Q4', volume: 0, profit: 0 }
  ]
};

// ---------- Stats by Node ----------

export const NODE_STATS: Record<string, StatsData> = {
  F0: { volume: 845200, rebate: 38260, label: 'Tổng Đại Lý F0' },
  'F1-X': { volume: 500000, rebate: 7500, label: 'Đại lý F1-X' },
  'F1-Y': { volume: 420000, rebate: 6300, label: 'Đại lý F1-Y' },
  'F1-Z': { volume: 325600, rebate: 4884, label: 'Đại lý F1-Z' },
  F1: { volume: 500000, rebate: 7500, label: 'Đại lý F1 (bạn)' },
  'F2-A': { volume: 210000, rebate: 2100, label: 'Trader F2-A' },
  'F2-B': { volume: 235000, rebate: 2350, label: 'Trader F2-B' },
  'F2-C': { volume: 55000, rebate: 550, label: 'Trader F2-C' },
  'F2-D': { volume: 180000, rebate: 1800, label: 'Trader F2-D' },
  'F2-E': { volume: 140000, rebate: 1400, label: 'Trader F2-E' },
  'F2-F': { volume: 100000, rebate: 1000, label: 'Trader F2-F' },
  'F2-G': { volume: 80000, rebate: 800, label: 'Trader F2-G' },
  'F2-H': { volume: 145600, rebate: 1456, label: 'Trader F2-H' }
};
