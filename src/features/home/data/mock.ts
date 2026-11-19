import type { HomeOverview } from '../api/types';

// Series values are tuned so the generated paths match the design's curves
export const homeOverviewMock: HomeOverview = {
  greeting: { name: 'Minh', weekday: 'thu', date: '08/11', month: 11, previousMonth: 10 },
  commission: {
    total: 4812.36,
    currency: 'USD',
    changePct: 12.4,
    today: 564.4,
    avgPerDay: 601.55,
    points: [
      {
        date: '01/11',
        weekday: 'sun',
        value: 512.44,
        previousDate: '01/10',
        previousValue: 455.24
      },
      {
        date: '02/11',
        weekday: 'mon',
        value: 688.08,
        previousDate: '02/10',
        previousValue: 602.36
      },
      {
        date: '03/11',
        weekday: 'tue',
        value: 590.26,
        previousDate: '03/10',
        previousValue: 540.86
      },
      { date: '04/11', weekday: 'wed', value: 731.8, previousDate: '04/10', previousValue: 610.25 },
      {
        date: '05/11',
        weekday: 'thu',
        value: 402.16,
        previousDate: '05/10',
        previousValue: 388.44
      },
      {
        date: '06/11',
        weekday: 'fri',
        value: 618.88,
        previousDate: '06/10',
        previousValue: 572.08
      },
      { date: '07/11', weekday: 'sat', value: 704.34, previousDate: '07/10', previousValue: 640.1 },
      {
        date: '08/11',
        weekday: 'sun',
        value: 564.4,
        previousDate: '08/10',
        previousValue: 513,
        isToday: true
      }
    ]
  },
  wallet: {
    balance: 3240.18,
    currency: 'USD',
    network: 'USDT · BEP-20',
    pending: {
      id: 'WD-0007',
      amount: 400,
      asset: 'USDT',
      confirmations: 8,
      requiredConfirmations: 15,
      etaSeconds: 30
    },
    processing: 400,
    withdrawnTotal: 18600
  },
  stats: {
    volumeLots: 1900.8,
    volumeChangePct: 8.1,
    volumeSeries: [151, 299, 246, 360, 100, 270, 314, 180],
    paidTotal: 15206.4,
    paidCurrency: 'USD',
    paidChangePct: 10.2,
    paidSeries: [1437.59, 2124.81, 1737.81, 2300, 1000, 1849.75, 2187.64, 1671.45],
    members: 198,
    f1Count: 12,
    f2Count: 186,
    membersDelta: 9,
    membersSeries: [189, 190, 192, 193, 193, 195, 197, 198]
  },
  split: {
    total: 15206.4,
    currency: 'USD',
    sampleTicket: '88812345',
    you: { amount: 4812.36, pct: 31.6 },
    f1: { count: 12, amount: 6328.91, pct: 41.6 },
    f2: { count: 186, amount: 4065.13, pct: 26.8 }
  },
  actions: [
    { id: 'unlinked', kind: 'unlinked', count: 14, keepPct: 100 },
    {
      id: 'clawback-88812345',
      kind: 'clawback',
      amount: -60,
      currency: 'USD',
      ticket: '88812345',
      reason: 'scalping'
    },
    {
      id: 'withdrawal-WD-0007',
      kind: 'withdrawal',
      amount: 400,
      asset: 'USDT',
      confirmations: 8,
      requiredConfirmations: 15
    }
  ],
  topAgents: [
    {
      id: 'f1-lan',
      name: 'Trần Thị Lan',
      initials: 'TL',
      tone: 2,
      r1Rate: 70,
      lots: 612.4,
      keepAmount: 1469.76
    },
    {
      id: 'f1-thao',
      name: 'Nguyễn Thị Phương Thảo',
      initials: 'PT',
      tone: 3,
      r1Rate: 65,
      lots: 488.15,
      keepAmount: 1366.82
    },
    {
      id: 'f1-bao',
      name: 'Lê Quốc Bảo',
      initials: 'QB',
      tone: 4,
      r1Rate: 72.5,
      lots: 301.6,
      keepAmount: 663.52
    },
    {
      id: 'f1-duc',
      name: 'Phạm Minh Đức',
      initials: 'MĐ',
      tone: 5,
      r1Rate: 60,
      lots: 198.3,
      keepAmount: 634.56
    }
  ],
  activity: [
    {
      id: 'act-1',
      kind: 'commission',
      amount: 30,
      currency: 'USD',
      ticket: '88812401',
      trader: 'Lê Văn Hùng',
      time: { type: 'minutes', value: 3 }
    },
    {
      id: 'act-2',
      kind: 'linked',
      trader: 'Phan Thị Mỹ Duyên',
      agent: 'Trần Thị Lan',
      time: { type: 'minutes', value: 28 }
    },
    {
      id: 'act-3',
      kind: 'clawback',
      amount: -60,
      currency: 'USD',
      ticket: '88812345',
      reason: 'scalping',
      time: { type: 'hours', value: 8 }
    },
    {
      id: 'act-4',
      kind: 'withdrawal',
      withdrawalId: 'WD-0006',
      amount: 2000,
      asset: 'USDT',
      confirmations: 15,
      time: { type: 'date', value: '05/11' }
    },
    {
      id: 'act-5',
      kind: 'r1Saved',
      agent: 'Lê Quốc Bảo',
      rate: 72.5,
      effectiveDate: '04/11',
      time: { type: 'date', value: '04/11' }
    }
  ]
};
