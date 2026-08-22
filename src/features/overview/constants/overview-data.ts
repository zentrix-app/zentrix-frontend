// ============================================================
// ZENTRIX CRM - Dashboard Overview Constants & Realistic Mock Data
// ============================================================

export type OverviewPeriod = 'day' | 'week' | 'month' | 'quarter' | 'year';

export interface OverviewMetrics {
  totalVolume: number;
  totalVolumeFormatted: string;
  volumeGrowth: number;

  grossRebate: number;
  grossRebateFormatted: string;
  grossRebateGrowth: number;
  averageRebateRate: number;

  netCommission: number;
  netCommissionFormatted: string;
  netCommissionGrowth: number;
  retainedProfitRate: number;

  totalAffiliates: number;
  f1Count: number;
  f2Count: number;
  activeTradersCount: number;
  networkGrowth: number;
}

export interface VolumeTrendPoint {
  date: string;
  label: string;
  volume: number;
  commissionGross: number;
  commissionNet: number;
  tradesCount: number;
}

export interface ExchangeLeaderboardItem {
  id: string;
  name: string;
  slug: string;
  logo: string;
  color: string;
  badgeBg: string;
  status: 'live' | 'active' | 'syncing';
  tier: 'F0' | 'F1' | 'F2';
  rebateRate: number;
  volume30d: number;
  volumeFormatted: string;
  commissionEarned: number;
  commissionFormatted: string;
  tradersCount: number;
  growth: number;
}

export interface RecentTradeActivity {
  id: string;
  traderId: string;
  traderLabel: string;
  exchange: string;
  exchangeName: string;
  exchangeColor: string;
  pair: string;
  type: 'BUY' | 'SELL';
  volume: number;
  volumeFormatted: string;
  commissionF0: number;
  commissionF0Formatted: string;
  timestamp: string;
  status: 'completed' | 'processing';
}

// ---------------- Period Metrics ----------------
export const OVERVIEW_METRICS: Record<OverviewPeriod, OverviewMetrics> = {
  day: {
    totalVolume: 184500,
    totalVolumeFormatted: '$184,500',
    volumeGrowth: 14.2,
    grossRebate: 7380,
    grossRebateFormatted: '$7,380',
    grossRebateGrowth: 11.5,
    averageRebateRate: 40.0,
    netCommission: 4428,
    netCommissionFormatted: '$4,428',
    netCommissionGrowth: 15.8,
    retainedProfitRate: 60.0,
    totalAffiliates: 58,
    f1Count: 12,
    f2Count: 46,
    activeTradersCount: 41,
    networkGrowth: 5.2
  },
  week: {
    totalVolume: 924300,
    totalVolumeFormatted: '$924,300',
    volumeGrowth: 16.8,
    grossRebate: 38820,
    grossRebateFormatted: '$38,820',
    grossRebateGrowth: 14.1,
    averageRebateRate: 42.0,
    netCommission: 23292,
    netCommissionFormatted: '$23,292',
    netCommissionGrowth: 18.2,
    retainedProfitRate: 60.0,
    totalAffiliates: 58,
    f1Count: 12,
    f2Count: 46,
    activeTradersCount: 48,
    networkGrowth: 8.7
  },
  month: {
    totalVolume: 3428950,
    totalVolumeFormatted: '$3,428,950',
    volumeGrowth: 18.4,
    grossRebate: 147444,
    grossRebateFormatted: '$147,444',
    grossRebateGrowth: 15.6,
    averageRebateRate: 43.0,
    netCommission: 88466,
    netCommissionFormatted: '$88,466',
    netCommissionGrowth: 21.3,
    retainedProfitRate: 60.0,
    totalAffiliates: 58,
    f1Count: 12,
    f2Count: 46,
    activeTradersCount: 52,
    networkGrowth: 12.5
  },
  quarter: {
    totalVolume: 10840200,
    totalVolumeFormatted: '$10,840,200',
    volumeGrowth: 24.6,
    grossRebate: 476968,
    grossRebateFormatted: '$476,968',
    grossRebateGrowth: 22.0,
    averageRebateRate: 44.0,
    netCommission: 286180,
    netCommissionFormatted: '$286,180',
    netCommissionGrowth: 26.4,
    retainedProfitRate: 60.0,
    totalAffiliates: 58,
    f1Count: 12,
    f2Count: 46,
    activeTradersCount: 55,
    networkGrowth: 28.0
  },
  year: {
    totalVolume: 42150800,
    totalVolumeFormatted: '$42,150,800',
    volumeGrowth: 38.5,
    grossRebate: 1896786,
    grossRebateFormatted: '$1,896,786',
    grossRebateGrowth: 35.2,
    averageRebateRate: 45.0,
    netCommission: 1138071,
    netCommissionFormatted: '$1,138,071',
    netCommissionGrowth: 41.0,
    retainedProfitRate: 60.0,
    totalAffiliates: 58,
    f1Count: 12,
    f2Count: 46,
    activeTradersCount: 58,
    networkGrowth: 45.0
  }
};

// ---------------- Trend Timeline Data ----------------
export const VOLUME_TREND_DATA: Record<OverviewPeriod, VolumeTrendPoint[]> = {
  day: [
    {
      date: '00:00',
      label: '00:00',
      volume: 8200,
      commissionGross: 328,
      commissionNet: 196,
      tradesCount: 12
    },
    {
      date: '04:00',
      label: '04:00',
      volume: 14500,
      commissionGross: 580,
      commissionNet: 348,
      tradesCount: 24
    },
    {
      date: '08:00',
      label: '08:00',
      volume: 38900,
      commissionGross: 1556,
      commissionNet: 933,
      tradesCount: 65
    },
    {
      date: '12:00',
      label: '12:00',
      volume: 46200,
      commissionGross: 1848,
      commissionNet: 1108,
      tradesCount: 78
    },
    {
      date: '16:00',
      label: '16:00',
      volume: 42100,
      commissionGross: 1684,
      commissionNet: 1010,
      tradesCount: 71
    },
    {
      date: '20:00',
      label: '20:00',
      volume: 34600,
      commissionGross: 1384,
      commissionNet: 830,
      tradesCount: 59
    }
  ],
  week: [
    {
      date: 'T2',
      label: 'Thứ Hai',
      volume: 112000,
      commissionGross: 4704,
      commissionNet: 2822,
      tradesCount: 185
    },
    {
      date: 'T3',
      label: 'Thứ Ba',
      volume: 128500,
      commissionGross: 5397,
      commissionNet: 3238,
      tradesCount: 210
    },
    {
      date: 'T4',
      label: 'Thứ Tư',
      volume: 145200,
      commissionGross: 6098,
      commissionNet: 3658,
      tradesCount: 234
    },
    {
      date: 'T5',
      label: 'Thứ Năm',
      volume: 139800,
      commissionGross: 5871,
      commissionNet: 3522,
      tradesCount: 220
    },
    {
      date: 'T6',
      label: 'Thứ Sáu',
      volume: 172400,
      commissionGross: 7240,
      commissionNet: 4344,
      tradesCount: 289
    },
    {
      date: 'T7',
      label: 'Thứ Bảy',
      volume: 118200,
      commissionGross: 4964,
      commissionNet: 2978,
      tradesCount: 195
    },
    {
      date: 'CN',
      label: 'Chủ Nhật',
      volume: 108200,
      commissionGross: 4544,
      commissionNet: 2726,
      tradesCount: 178
    }
  ],
  month: [
    {
      date: '01/05',
      label: 'Tuần 1',
      volume: 742000,
      commissionGross: 31906,
      commissionNet: 19143,
      tradesCount: 1180
    },
    {
      date: '08/05',
      label: 'Tuần 2',
      volume: 864500,
      commissionGross: 37173,
      commissionNet: 22304,
      tradesCount: 1390
    },
    {
      date: '15/05',
      label: 'Tuần 3',
      volume: 915200,
      commissionGross: 39353,
      commissionNet: 23612,
      tradesCount: 1460
    },
    {
      date: '22/05',
      label: 'Tuần 4',
      volume: 907250,
      commissionGross: 39011,
      commissionNet: 23406,
      tradesCount: 1445
    }
  ],
  quarter: [
    {
      date: 'Tháng 1',
      label: 'Tháng 1',
      volume: 3120000,
      commissionGross: 137280,
      commissionNet: 82368,
      tradesCount: 4890
    },
    {
      date: 'Tháng 2',
      label: 'Tháng 2',
      volume: 3680000,
      commissionGross: 161920,
      commissionNet: 97152,
      tradesCount: 5820
    },
    {
      date: 'Tháng 3',
      label: 'Tháng 3',
      volume: 4040200,
      commissionGross: 177768,
      commissionNet: 106660,
      tradesCount: 6410
    }
  ],
  year: [
    {
      date: 'Q1',
      label: 'Quý 1',
      volume: 8940000,
      commissionGross: 402300,
      commissionNet: 241380,
      tradesCount: 14200
    },
    {
      date: 'Q2',
      label: 'Quý 2',
      volume: 10450000,
      commissionGross: 470250,
      commissionNet: 282150,
      tradesCount: 16800
    },
    {
      date: 'Q3',
      label: 'Quý 3',
      volume: 11240000,
      commissionGross: 505800,
      commissionNet: 303480,
      tradesCount: 18100
    },
    {
      date: 'Q4',
      label: 'Quý 4',
      volume: 11520800,
      commissionGross: 518436,
      commissionNet: 311061,
      tradesCount: 18700
    }
  ]
};

// ---------------- Exchange Volume Share (Donut Chart) ----------------
export interface ExchangeSharePoint {
  exchange: string;
  name: string;
  volume: number;
  share: number;
  commission: number;
  fill: string;
}

export const EXCHANGE_SHARE_DATA: ExchangeSharePoint[] = [
  {
    exchange: 'binance',
    name: 'Binance',
    volume: 1420500,
    share: 41.4,
    commission: 71025,
    fill: '#F3BA2F'
  },
  {
    exchange: 'bybit',
    name: 'Bybit',
    volume: 965200,
    share: 28.1,
    commission: 43434,
    fill: '#FF9900'
  },
  { exchange: 'okx', name: 'OKX', volume: 540800, share: 15.8, commission: 21632, fill: '#38BDF8' },
  {
    exchange: 'bingx',
    name: 'BingX',
    volume: 285450,
    share: 8.3,
    commission: 12845,
    fill: '#6366F1'
  },
  {
    exchange: 'exness',
    name: 'Exness',
    volume: 217000,
    share: 6.4,
    commission: 9765,
    fill: '#10B981'
  }
];

// ---------------- Profit Rate Bar Chart Data ----------------
export interface ExchangeProfitBarPoint {
  name: string;
  slug: string;
  rebateRate: number;
  profitAmount: number;
  fill: string;
}

export const EXCHANGE_PROFIT_BAR_DATA: ExchangeProfitBarPoint[] = [
  { name: 'Binance', slug: 'binance', rebateRate: 50, profitAmount: 71025, fill: '#F3BA2F' },
  { name: 'Bybit', slug: 'bybit', rebateRate: 45, profitAmount: 43434, fill: '#FF9900' },
  { name: 'OKX', slug: 'okx', rebateRate: 40, profitAmount: 21632, fill: '#38BDF8' },
  { name: 'BingX', slug: 'bingx', rebateRate: 45, profitAmount: 12845, fill: '#6366F1' },
  { name: 'Exness', slug: 'exness', rebateRate: 45, profitAmount: 9765, fill: '#10B981' }
];

// ---------------- Exchange Leaderboard ----------------
export const EXCHANGE_LEADERBOARD: ExchangeLeaderboardItem[] = [
  {
    id: 'binance',
    name: 'Binance',
    slug: 'binance',
    logo: 'B',
    color: '#F3BA2F',
    badgeBg: 'bg-[#F3BA2F]/10 text-[#F3BA2F] border-[#F3BA2F]/30',
    status: 'live',
    tier: 'F0',
    rebateRate: 50,
    volume30d: 1420500,
    volumeFormatted: '$1,420,500',
    commissionEarned: 71025,
    commissionFormatted: '$71,025.00',
    tradersCount: 26,
    growth: 22.4
  },
  {
    id: 'bybit',
    name: 'Bybit',
    slug: 'bybit',
    logo: 'BY',
    color: '#FF9900',
    badgeBg: 'bg-[#FF9900]/10 text-[#FF9900] border-[#FF9900]/30',
    status: 'live',
    tier: 'F0',
    rebateRate: 45,
    volume30d: 965200,
    volumeFormatted: '$965,200',
    commissionEarned: 43434,
    commissionFormatted: '$43,434.00',
    tradersCount: 16,
    growth: 17.8
  },
  {
    id: 'okx',
    name: 'OKX',
    slug: 'okx',
    logo: 'OK',
    color: '#38BDF8',
    badgeBg: 'bg-[#38BDF8]/10 text-[#38BDF8] border-[#38BDF8]/30',
    status: 'live',
    tier: 'F0',
    rebateRate: 40,
    volume30d: 540800,
    volumeFormatted: '$540,800',
    commissionEarned: 21632,
    commissionFormatted: '$21,632.00',
    tradersCount: 8,
    growth: 14.1
  },
  {
    id: 'bingx',
    name: 'BingX',
    slug: 'bingx',
    logo: 'BX',
    color: '#6366F1',
    badgeBg: 'bg-[#6366F1]/10 text-[#6366F1] border-[#6366F1]/30',
    status: 'active',
    tier: 'F1',
    rebateRate: 45,
    volume30d: 285450,
    volumeFormatted: '$285,450',
    commissionEarned: 12845,
    commissionFormatted: '$12,845.00',
    tradersCount: 5,
    growth: 9.6
  },
  {
    id: 'exness',
    name: 'Exness',
    slug: 'exness',
    logo: 'EX',
    color: '#10B981',
    badgeBg: 'bg-[#10B981]/10 text-[#10B981] border-[#10B981]/30',
    status: 'active',
    tier: 'F0',
    rebateRate: 45,
    volume30d: 217000,
    volumeFormatted: '$217,000',
    commissionEarned: 9765,
    commissionFormatted: '$9,765.00',
    tradersCount: 3,
    growth: 12.0
  }
];

// ---------------- Recent Live Rebate Transactions ----------------
export const RECENT_TRADES_ACTIVITY: RecentTradeActivity[] = [
  {
    id: 'TX-89421',
    traderId: 'TRD-8821',
    traderLabel: 'trader_8821@gmail.com',
    exchange: 'binance',
    exchangeName: 'Binance',
    exchangeColor: '#F3BA2F',
    pair: 'BTC/USDT',
    type: 'BUY',
    volume: 45200,
    volumeFormatted: '$45,200',
    commissionF0: 226.0,
    commissionF0Formatted: '+$226.00',
    timestamp: '2 phút trước',
    status: 'completed'
  },
  {
    id: 'TX-89420',
    traderId: 'TRD-4109',
    traderLabel: 'trader_4109@gmail.com',
    exchange: 'bybit',
    exchangeName: 'Bybit',
    exchangeColor: '#FF9900',
    pair: 'ETH/USDT',
    type: 'SELL',
    volume: 28400,
    volumeFormatted: '$28,400',
    commissionF0: 127.8,
    commissionF0Formatted: '+$127.80',
    timestamp: '5 phút trước',
    status: 'completed'
  },
  {
    id: 'TX-89419',
    traderId: 'TRD-1284',
    traderLabel: 'trader_1284@gmail.com',
    exchange: 'okx',
    exchangeName: 'OKX',
    exchangeColor: '#38BDF8',
    pair: 'SOL/USDT',
    type: 'BUY',
    volume: 15600,
    volumeFormatted: '$15,600',
    commissionF0: 62.4,
    commissionF0Formatted: '+$62.40',
    timestamp: '11 phút trước',
    status: 'completed'
  },
  {
    id: 'TX-89418',
    traderId: 'TRD-9032',
    traderLabel: 'trader_9032@gmail.com',
    exchange: 'bingx',
    exchangeName: 'BingX',
    exchangeColor: '#6366F1',
    pair: 'DOGE/USDT',
    type: 'BUY',
    volume: 8900,
    volumeFormatted: '$8,900',
    commissionF0: 40.05,
    commissionF0Formatted: '+$40.05',
    timestamp: '18 phút trước',
    status: 'completed'
  },
  {
    id: 'TX-89417',
    traderId: 'TRD-7712',
    traderLabel: 'trader_7712@gmail.com',
    exchange: 'exness',
    exchangeName: 'Exness',
    exchangeColor: '#10B981',
    pair: 'XAU/USD',
    type: 'SELL',
    volume: 62000,
    volumeFormatted: '$62,000',
    commissionF0: 279.0,
    commissionF0Formatted: '+$279.00',
    timestamp: '25 phút trước',
    status: 'completed'
  },
  {
    id: 'TX-89416',
    traderId: 'TRD-5501',
    traderLabel: 'trader_5501@gmail.com',
    exchange: 'binance',
    exchangeName: 'Binance',
    exchangeColor: '#F3BA2F',
    pair: 'BNB/USDT',
    type: 'BUY',
    volume: 19800,
    volumeFormatted: '$19,800',
    commissionF0: 99.0,
    commissionF0Formatted: '+$99.00',
    timestamp: '32 phút trước',
    status: 'completed'
  }
];
