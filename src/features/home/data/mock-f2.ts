import type { F2HomeOverview, F2UnlinkedHomeOverview } from '../api/types';

// F2 Lê Văn Hùng, November; chart is cumulative: 309.12 received − 56.00 clawback = 253.12
export const homeOverviewF2Mock: F2HomeOverview = {
  greeting: { name: 'Hùng', weekday: 'thu', date: '08/11', month: 11, previousMonth: 10 },
  rebate: {
    total: 253.12,
    currency: 'USD',
    changePct: 92.9,
    today: -26.88,
    avgPerDay: 31.64,
    received: 309.12,
    clawedBack: -56,
    chartMax: 320,
    points: [
      { date: '01/11', weekday: 'sun', value: 0, previousDate: '01/10', previousValue: 0 },
      { date: '02/11', weekday: 'mon', value: 0, previousDate: '02/10', previousValue: 0 },
      { date: '03/11', weekday: 'tue', value: 0, previousDate: '03/10', previousValue: 0 },
      { date: '04/11', weekday: 'wed', value: 0, previousDate: '04/10', previousValue: 0 },
      { date: '05/11', weekday: 'thu', value: 0, previousDate: '05/10', previousValue: 12.4 },
      { date: '06/11', weekday: 'fri', value: 0, previousDate: '06/10', previousValue: 40.1 },
      { date: '07/11', weekday: 'sat', value: 280, previousDate: '07/10', previousValue: 98.6 },
      {
        date: '08/11',
        weekday: 'sun',
        value: 253.12,
        previousDate: '08/10',
        previousValue: 131.25,
        isToday: true
      }
    ]
  },
  wallet: {
    balance: -6,
    currency: 'USD',
    network: 'USDT · BEP-20',
    processing: 0,
    withdrawnTotal: 1240
  },
  negativeBalance: {
    amount: -6,
    currency: 'USD',
    clawbackId: 'CB-2026-11-07-88812345',
    ticket: '88812345'
  },
  stats: {
    volumeLots: 138,
    volumeChangePct: 43.2,
    volumeSeries: [0, 0, 0, 0, 0, 0, 125, 13],
    withdrawnTotal: 1240,
    currency: 'USD'
  },
  agent: { code: 'LAN2025', since: '05/10/2026 10:00' },
  accounts: [
    {
      id: 'acc-51234567',
      platform: 'MT5',
      number: '51234567',
      type: 'Standard',
      currency: 'USD',
      status: 'active'
    },
    {
      id: 'acc-70011223',
      platform: 'MT4',
      number: '70011223',
      type: 'Cent',
      currency: 'USC',
      status: 'active'
    },
    {
      id: 'acc-51230001',
      platform: 'MT5',
      number: '51230001',
      type: 'Standard',
      currency: 'USD',
      status: 'archived'
    }
  ],
  trades: [
    {
      id: 'tr-88812401',
      ticket: '88812401',
      account: '51234567',
      symbol: 'XAUUSD',
      lots: 12.5,
      closedAt: '08/11 09:42',
      rebate: 28,
      status: 'received'
    },
    {
      id: 'tr-70011245',
      ticket: '70011245',
      account: '70011223',
      symbol: 'GBPUSD',
      lots: 0.5,
      closedAt: '08/11 08:03',
      rebate: 1.12,
      status: 'received'
    },
    {
      id: 'cb-88812345',
      ticket: 'CB-2026-11-07-88812345',
      account: '51234567',
      closedAt: '08/11 02:05',
      rebate: -56,
      status: 'clawback',
      detailTicket: '88812345'
    },
    {
      id: 'tr-88812345',
      ticket: '88812345',
      account: '51234567',
      symbol: 'XAUUSD',
      lots: 125,
      closedAt: '07/11 09:00',
      rebate: 280,
      status: 'partialClawback',
      detailTicket: '88812345'
    }
  ]
};

// F2 Đỗ Minh Khoa, not linked: trades earn no rebate yet
export const homeOverviewF2UnlinkedMock: F2UnlinkedHomeOverview = {
  greeting: { name: 'Khoa', weekday: 'thu', date: '08/11', month: 11, previousMonth: 10 },
  volumeLots: 21.4,
  volumeSeries: [2.1, 3.4, 1.8, 4.2, 0.9, 3.6, 2.7, 2.7],
  rebate: 0,
  available: 0,
  withdrawnTotal: 0,
  currency: 'USD'
};
