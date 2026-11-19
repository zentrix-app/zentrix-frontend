import type { F1Agent, NetworkOverview, NetworkTrader, R1HistoryEntry } from '../api/types';

// Mock rebate the exchange pays per lot on a branch
const PAID_PER_LOT = 8;
const TRADE_ID = '88812345';

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function trader(
  id: string,
  name: string,
  initials: string,
  tone: NetworkTrader['tone'],
  lots: number,
  received: number,
  isNew = false
): NetworkTrader {
  return { id, name, initials, tone, lots, received, isNew, tradeId: TRADE_ID };
}

interface AgentSeed {
  id: string;
  name: string;
  shortName: string;
  initials: string;
  tone: F1Agent['tone'];
  code: string;
  joinedAt: string;
  lots: number;
  r1: number | null;
  traderCount: number;
  traders: NetworkTrader[];
  history: R1HistoryEntry[];
}

function buildAgent(seed: AgentSeed): F1Agent {
  const branchPaid = round2(seed.lots * PAID_PER_LOT);
  const agentReceived = round2((branchPaid * (seed.r1 ?? 0)) / 100);
  return {
    ...seed,
    draftR1: null,
    branchPaid,
    agentReceived,
    youKeep: round2(branchPaid - agentReceived),
    r2: 40
  };
}

const lan: F1Agent = {
  id: 'f1-lan',
  name: 'Trần Thị Lan',
  shortName: 'Lan',
  initials: 'TL',
  tone: 2,
  code: 'LAN2025',
  joinedAt: '2026-10-03',
  lots: 612.4,
  r1: 70,
  draftR1: 72.5,
  branchPaid: 4899.2,
  agentReceived: 3429.44,
  youKeep: 1469.76,
  r2: 40,
  traderCount: 42,
  traders: [
    trader('t-hung', 'Lê Văn Hùng', 'VH', 3, 138, 309.12),
    trader('t-ha', 'Đặng Thu Hà', 'TH', 4, 64.2, 143.81),
    trader('t-phuc', 'Trương Văn Phúc', 'VP', 5, 48, 107.52),
    trader('t-ngoc', 'Tôn Nữ Hoàng Bảo Ngọc', 'BN', 1, 22.8, 51.07),
    trader('t-trang', 'Lý Thị Thu Trang', 'TT', 2, 12.3, 27.55),
    trader('t-duyen', 'Phan Thị Mỹ Duyên', 'MD', 4, 0, 0, true)
  ],
  history: [
    { rate: 70, from: '2026-10-20', to: null },
    { rate: 65, from: '2026-10-03', to: '2026-10-20' }
  ]
};

const others: F1Agent[] = [
  buildAgent({
    id: 'f1-thao',
    name: 'Nguyễn Thị Phương Thảo',
    shortName: 'Thảo',
    initials: 'PT',
    tone: 3,
    code: 'THAO68',
    joinedAt: '2026-09-12',
    lots: 488.15,
    r1: 65,
    traderCount: 38,
    traders: [
      trader('t-khanh', 'Đỗ Minh Khánh', 'MK', 1, 96.4, 215.94),
      trader('t-vy', 'Huỳnh Tường Vy', 'TV', 5, 71.25, 159.6),
      trader('t-son', 'Cao Thanh Sơn', 'TS', 2, 40.1, 89.82),
      trader('t-nhi', 'Mai Yến Nhi', 'YN', 4, 0, 0, true)
    ],
    history: [{ rate: 65, from: '2026-09-12', to: null }]
  }),
  buildAgent({
    id: 'f1-bao',
    name: 'Lê Quốc Bảo',
    shortName: 'Bảo',
    initials: 'QB',
    tone: 4,
    code: 'QBAO79',
    joinedAt: '2026-08-25',
    lots: 301.6,
    r1: 72.5,
    traderCount: 31,
    traders: [
      trader('t-tuan', 'Vũ Anh Tuấn', 'AT', 2, 82.5, 184.8),
      trader('t-lien', 'Ngô Thị Liên', 'TL', 3, 55, 123.2),
      trader('t-dat', 'Bùi Tiến Đạt', 'TD', 1, 19.75, 44.24)
    ],
    history: [
      { rate: 72.5, from: '2026-09-15', to: null },
      { rate: 70, from: '2026-08-25', to: '2026-09-15' }
    ]
  }),
  buildAgent({
    id: 'f1-duc',
    name: 'Phạm Minh Đức',
    shortName: 'Đức',
    initials: 'MĐ',
    tone: 5,
    code: 'DUCPM',
    joinedAt: '2026-07-30',
    lots: 198.3,
    r1: 60,
    traderCount: 24,
    traders: [
      trader('t-quang', 'Trịnh Văn Quang', 'VQ', 4, 61.2, 137.09),
      trader('t-hoa', 'Lâm Thị Hoa', 'LH', 1, 33.4, 74.82),
      trader('t-kiet', 'Tạ Gia Kiệt', 'GK', 2, 8.6, 19.26)
    ],
    history: [{ rate: 60, from: '2026-07-30', to: null }]
  }),
  buildAgent({
    id: 'f1-yen',
    name: 'Võ Hoàng Yến',
    shortName: 'Yến',
    initials: 'VY',
    tone: 1,
    code: 'YENVH',
    joinedAt: '2026-11-02',
    lots: 96.75,
    r1: null,
    traderCount: 9,
    traders: [
      trader('t-long', 'Đinh Hải Long', 'HL', 3, 52.3, 117.15),
      trader('t-thu', 'Kiều Anh Thư', 'AT', 5, 0, 0, true)
    ],
    history: []
  })
];

export const networkMock: NetworkOverview = {
  stats: {
    members: 198,
    f1Agents: 12,
    f2Traders: 186,
    unlinked: 14,
    monthLots: 1900.8
  },
  root: {
    initials: 'MN',
    lots: 1900.8,
    kept: 4812.36
  },
  agents: [lan, ...others],
  hiddenAgentCount: 7,
  r1Presets: [65, 70, 72.5, 75],
  defaultAgentId: lan.id
};
