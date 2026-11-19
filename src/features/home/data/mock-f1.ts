import type { F1HomeOverview } from '../api/types';

// F1 Trần Thị Lan (LAN2025), November; daily points sum to the 2,057.66 total
export const homeOverviewF1Mock: F1HomeOverview = {
  greeting: { name: 'Lan', weekday: 'thu', date: '08/11', month: 11, previousMonth: 10 },
  commission: {
    total: 2057.66,
    currency: 'USD',
    changePct: 10.9,
    today: 242.56,
    avgPerDay: 257.21,
    chartMax: 340,
    points: [
      { date: '01/11', weekday: 'sun', value: 218.4, previousDate: '01/10', previousValue: 195.2 },
      { date: '02/11', weekday: 'mon', value: 296.12, previousDate: '02/10', previousValue: 258.6 },
      { date: '03/11', weekday: 'tue', value: 251.83, previousDate: '03/10', previousValue: 231.4 },
      { date: '04/11', weekday: 'wed', value: 309.57, previousDate: '04/10', previousValue: 262.1 },
      { date: '05/11', weekday: 'thu', value: 172.06, previousDate: '05/10', previousValue: 166.3 },
      { date: '06/11', weekday: 'fri', value: 266.94, previousDate: '06/10', previousValue: 244.8 },
      { date: '07/11', weekday: 'sat', value: 300.18, previousDate: '07/10', previousValue: 276.5 },
      {
        date: '08/11',
        weekday: 'sun',
        value: 242.56,
        previousDate: '08/10',
        previousValue: 219.9,
        isToday: true
      }
    ]
  },
  wallet: {
    balance: 2186.3,
    currency: 'USD',
    network: 'USDT · BEP-20',
    processing: 0,
    withdrawnTotal: 6500
  },
  stats: {
    volumeLots: 612.4,
    volumeChangePct: 10.9,
    volumeSeries: [65, 88.13, 74.95, 92.13, 51.21, 79.45, 89.34, 72.19],
    branchTotal: 3429.44,
    branchChangePct: 10.9,
    branchSeries: [364, 493.53, 419.72, 515.93, 286.78, 444.92, 500.3, 404.26],
    traders: 42,
    tradersActive: 39,
    linkedThisMonth: 3,
    tradersSeries: [39, 39, 40, 40, 41, 41, 41, 42]
  },
  split: {
    total: 3429.44,
    currency: 'USD',
    sampleTicket: '88812345',
    r2Rate: 40,
    you: { amount: 2057.66, pct: 60 },
    traders: { count: 42, amount: 1371.78, pct: 40 }
  },
  actions: [
    { id: 'idle', kind: 'idleTraders', count: 3 },
    {
      id: 'clawback-88812345',
      kind: 'clawback',
      amount: -84,
      currency: 'USD',
      ticket: '88812345',
      reason: 'scalping'
    },
    { id: 'invite', kind: 'invite', code: 'LAN2025', linkedThisMonth: 3 }
  ],
  topTraders: [
    {
      id: 'f2-hung',
      name: 'Lê Văn Hùng',
      initials: 'VH',
      tone: 3,
      lots: 138,
      traderAmount: 309.12,
      keepAmount: 463.68
    },
    {
      id: 'f2-ha',
      name: 'Đặng Thu Hà',
      initials: 'TH',
      tone: 4,
      lots: 64.2,
      traderAmount: 143.81,
      keepAmount: 215.71
    },
    {
      id: 'f2-phuc',
      name: 'Trương Văn Phúc',
      initials: 'VP',
      tone: 5,
      lots: 48,
      traderAmount: 107.52,
      keepAmount: 161.28
    },
    {
      id: 'f2-ngoc',
      name: 'Tôn Nữ Hoàng Bảo Ngọc',
      initials: 'BN',
      tone: 1,
      lots: 22.8,
      traderAmount: 51.07,
      keepAmount: 76.61
    },
    {
      id: 'f2-trang',
      name: 'Lý Thị Thu Trang',
      initials: 'TT',
      tone: 2,
      lots: 12.3,
      traderAmount: 27.55,
      keepAmount: 41.33
    },
    {
      id: 'f2-duyen',
      name: 'Phan Thị Mỹ Duyên',
      initials: 'MD',
      tone: 3,
      lots: 0,
      traderAmount: 0,
      keepAmount: 0,
      isNew: true
    }
  ],
  activity: [
    {
      id: 'act-1',
      kind: 'commission',
      amount: 42,
      currency: 'USD',
      ticket: '88812401',
      trader: 'Lê Văn Hùng',
      time: { type: 'minutes', value: 3 }
    },
    {
      id: 'act-2',
      kind: 'joinedBranch',
      trader: 'Phan Thị Mỹ Duyên',
      time: { type: 'minutes', value: 28 }
    },
    {
      id: 'act-3',
      kind: 'clawback',
      amount: -84,
      currency: 'USD',
      ticket: '88812345',
      reason: 'scalping',
      time: { type: 'hours', value: 8 }
    },
    {
      id: 'act-4',
      kind: 'r2Saved',
      rate: 40,
      effectiveDate: '01/11',
      time: { type: 'date', value: '01/11' }
    }
  ]
};
