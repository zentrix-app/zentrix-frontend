import type {
  F1Agent,
  NetworkAvatarTone,
  NetworkOverview,
  NetworkTrader,
  R1HistoryEntry,
  UnlinkedTrader
} from '../api/types';

// Mock rebate the exchange pays per lot on a branch
export const PAID_PER_LOT = 8;
const R2 = 40;
const TRADE_ID = '88812345';

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/* ---------- Deterministic helpers (no Math.random) ---------- */

function hashString(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Seeded PRNG so the mock is identical on server and client
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function asciiFold(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase();
}

const MAIL_DOMAINS = ['gmail.com', 'gmail.com', 'yahoo.com', 'outlook.com'];

// People that also appear as login personas or in trade detail keep the same identity
const KNOWN_EMAILS: Record<string, string> = {
  'Trần Thị Lan': 'lan.tran@gmail.com',
  'Lê Văn Hùng': 'hung.le@gmail.com'
};
const KNOWN_ACCOUNTS: Record<string, string> = { 't-hung': '51234567' };

function emailOf(name: string): string {
  if (KNOWN_EMAILS[name]) return KNOWN_EMAILS[name];
  const parts = asciiFold(name).split(' ');
  const h = hashString(name);
  const domain = MAIL_DOMAINS[h % MAIL_DOMAINS.length];
  return `${parts[parts.length - 1]}.${parts[0]}${(h % 90) + 10}@${domain}`;
}

function accountOf(id: string): string {
  if (KNOWN_ACCOUNTS[id]) return KNOWN_ACCOUNTS[id];
  return String(30000000 + (hashString(id) % 60000000));
}

function toneOf(id: string): NetworkAvatarTone {
  return ((hashString(id) % 5) + 1) as NetworkAvatarTone;
}

/* ---------- Vietnamese name generator ---------- */

const FAMILY = [
  'Nguyễn',
  'Trần',
  'Lê',
  'Phạm',
  'Hoàng',
  'Huỳnh',
  'Phan',
  'Vũ',
  'Võ',
  'Đặng',
  'Bùi',
  'Đỗ',
  'Hồ',
  'Ngô',
  'Dương',
  'Lý',
  'Trịnh',
  'Đinh',
  'Lâm',
  'Mai',
  'Cao',
  'Tạ',
  'Châu',
  'Lương',
  'Tô'
];
const MALE_MIDDLE = ['Văn', 'Hữu', 'Đức', 'Minh', 'Quang', 'Thành', 'Gia', 'Anh', 'Tuấn', 'Công'];
const MALE_GIVEN = [
  'An',
  'Bình',
  'Cường',
  'Dũng',
  'Duy',
  'Hải',
  'Hiếu',
  'Huy',
  'Khang',
  'Khoa',
  'Kiên',
  'Long',
  'Lực',
  'Nam',
  'Nghĩa',
  'Nhân',
  'Phát',
  'Phong',
  'Quân',
  'Sang',
  'Tài',
  'Thắng',
  'Thiện',
  'Thịnh',
  'Toàn',
  'Trí',
  'Trung',
  'Việt',
  'Vinh'
];
const FEMALE_MIDDLE = ['Thị', 'Ngọc', 'Thu', 'Thanh', 'Mỹ', 'Kim', 'Bảo', 'Phương', 'Hồng', 'Diệu'];
const FEMALE_GIVEN = [
  'Anh',
  'Châu',
  'Chi',
  'Diễm',
  'Giang',
  'Hằng',
  'Hạnh',
  'Hiền',
  'Hoa',
  'Hương',
  'Huyền',
  'Linh',
  'Loan',
  'Mai',
  'Nga',
  'Ngân',
  'Nhung',
  'Oanh',
  'Quyên',
  'Quỳnh',
  'Tâm',
  'Thư',
  'Tiên',
  'Trâm',
  'Trinh',
  'Uyên',
  'Vân',
  'Xuân'
];

// Seeded with every hand-written name so generated ones never collide
const usedNames = new Set<string>([
  'Trần Thị Lan',
  'Nguyễn Thị Phương Thảo',
  'Lê Quốc Bảo',
  'Phạm Minh Đức',
  'Võ Hoàng Yến',
  'Đoàn Thanh Tùng',
  'Hồ Ngọc Ánh',
  'Châu Gia Huy',
  'Nguyễn Hữu Phước',
  'Lương Thị Kim Chi',
  'Dương Quang Vinh',
  'Mạc Thảo My',
  'Lê Văn Hùng',
  'Đặng Thu Hà',
  'Trương Văn Phúc',
  'Tôn Nữ Hoàng Bảo Ngọc',
  'Lý Thị Thu Trang',
  'Phan Thị Mỹ Duyên',
  'Đỗ Minh Khánh',
  'Huỳnh Tường Vy',
  'Cao Thanh Sơn',
  'Mai Yến Nhi',
  'Vũ Anh Tuấn',
  'Ngô Thị Liên',
  'Bùi Tiến Đạt',
  'Trịnh Văn Quang',
  'Lâm Thị Hoa',
  'Tạ Gia Kiệt',
  'Đinh Hải Long',
  'Kiều Anh Thư'
]);

function pick<T>(list: T[], rng: () => number): T {
  return list[Math.floor(rng() * list.length)];
}

function nextName(rng: () => number): { name: string; initials: string } {
  for (;;) {
    const female = rng() < 0.5;
    const family = pick(FAMILY, rng);
    const middle = pick(female ? FEMALE_MIDDLE : MALE_MIDDLE, rng);
    const given = pick(female ? FEMALE_GIVEN : MALE_GIVEN, rng);
    const name = `${family} ${middle} ${given}`;
    if (new Set([family, middle, given]).size < 3 || usedNames.has(name)) continue;
    usedNames.add(name);
    return { name, initials: `${middle[0]}${given[0]}`.toUpperCase() };
  }
}

// Splits `total` lots into cents by weight, capping each share at `cap`
function splitLots(total: number, weights: number[], cap: number): number[] {
  const capCents = Number.isFinite(cap) ? Math.round(cap * 100) - 1 : Infinity;
  const out = weights.map(() => 0);
  let open = weights.map((_, i) => i).filter((i) => weights[i] > 0);
  let left = Math.round(total * 100);
  for (;;) {
    const sum = open.reduce((s, i) => s + weights[i], 0);
    const over = open.filter((i) => (left * weights[i]) / sum > capCents);
    if (!over.length) break;
    for (const i of over) {
      out[i] = capCents;
      left -= capCents;
    }
    open = open.filter((i) => !over.includes(i));
  }
  const sum = open.reduce((s, i) => s + weights[i], 0);
  for (const i of open) out[i] = Math.floor((left * weights[i]) / sum);
  let rest = left - open.reduce((s, i) => s + out[i], 0);
  for (let k = 0; rest > 0; k = (k + 1) % open.length, rest--) out[open[k]] += 1;
  return out.map((cents) => cents / 100);
}

/* ---------- Traders ---------- */

function receivedFor(lots: number, r1: number | null): number {
  return round2((lots * PAID_PER_LOT * (r1 ?? 0) * R2) / 10000);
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
  return {
    id,
    name,
    initials,
    tone,
    lots,
    received,
    isNew,
    tradeId: TRADE_ID,
    email: emailOf(name),
    account: accountOf(id)
  };
}

interface TraderPlan {
  // Lots shared by the generated traders
  lots: number;
  count: number;
  newCount: number;
  // Generated traders stay below this lot so the known ones keep the top rows
  cap?: number;
}

function generateTraders(agentId: string, r1: number | null, plan: TraderPlan): NetworkTrader[] {
  const rng = seeded(hashString(agentId));
  const cap = plan.cap ?? Infinity;
  const raw = Array.from({ length: plan.count }, (_, i) =>
    i < plan.count - plan.newCount ? Math.pow(rng(), 2.2) : -1
  );
  // Flatten the spread until no share hits the cap, so values stay distinct
  let weights = raw;
  for (const base of [0.04, 0.15, 0.35, 0.7, 1.5, 4]) {
    weights = raw.map((r) => (r < 0 ? 0 : r + base));
    const sum = weights.reduce((s, w) => s + w, 0);
    if ((Math.max(...weights) / sum) * plan.lots < cap - 0.05) break;
  }
  const lots = splitLots(plan.lots, weights, cap);
  return lots.map((lot, i) => {
    const { name, initials } = nextName(rng);
    const id = `${agentId.replace('f1-', 't-')}-${i + 1}`;
    return trader(id, name, initials, toneOf(id), lot, receivedFor(lot, r1), lot === 0);
  });
}

function byLotsDesc(list: NetworkTrader[]): NetworkTrader[] {
  return list.toSorted((a, b) => b.lots - a.lots);
}

/* ---------- Agents ---------- */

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
  history: R1HistoryEntry[];
  // Known traders as [id, name, initials, tone, lots, isNew]
  known: Array<[string, string, string, NetworkAvatarTone, number, boolean?]>;
  plan: TraderPlan;
}

function buildAgent(seed: AgentSeed): F1Agent {
  const known = seed.known.map(([id, name, initials, tone, lots, isNew]) =>
    trader(id, name, initials, tone, lots, receivedFor(lots, seed.r1), isNew)
  );
  const traders = byLotsDesc([...known, ...generateTraders(seed.id, seed.r1, seed.plan)]);
  const branchPaid = round2(seed.lots * PAID_PER_LOT);
  const agentReceived = round2((branchPaid * (seed.r1 ?? 0)) / 100);
  return {
    id: seed.id,
    name: seed.name,
    shortName: seed.shortName,
    initials: seed.initials,
    tone: seed.tone,
    code: seed.code,
    email: emailOf(seed.name),
    joinedAt: seed.joinedAt,
    lots: seed.lots,
    r1: seed.r1,
    draftR1: null,
    branchPaid,
    agentReceived,
    youKeep: round2(branchPaid - agentReceived),
    r2: R2,
    traderCount: traders.length,
    traders,
    history: seed.history
  };
}

// Lan's 6 known traders keep their exact numbers; 36 more share the remaining 327.10 lots
const lanTraders = byLotsDesc([
  trader('t-hung', 'Lê Văn Hùng', 'VH', 3, 138, 309.12),
  trader('t-ha', 'Đặng Thu Hà', 'TH', 4, 64.2, 143.81),
  trader('t-phuc', 'Trương Văn Phúc', 'VP', 5, 48, 107.52),
  trader('t-ngoc', 'Tôn Nữ Hoàng Bảo Ngọc', 'BN', 1, 22.8, 51.07),
  trader('t-trang', 'Lý Thị Thu Trang', 'TT', 2, 12.3, 27.55),
  trader('t-duyen', 'Phan Thị Mỹ Duyên', 'MD', 4, 0, 0, true),
  ...generateTraders('f1-lan', 70, { lots: 327.1, count: 36, newCount: 2, cap: 12.3 })
]);

// Also the F1 persona: the branch page derives from this agent
export const lanAgent: F1Agent = {
  id: 'f1-lan',
  name: 'Trần Thị Lan',
  shortName: 'Lan',
  initials: 'TL',
  tone: 2,
  code: 'LAN2025',
  email: emailOf('Trần Thị Lan'),
  joinedAt: '2026-10-03',
  lots: 612.4,
  r1: 70,
  draftR1: 72.5,
  branchPaid: 4899.2,
  agentReceived: 3429.44,
  youKeep: 1469.76,
  r2: R2,
  traderCount: lanTraders.length,
  traders: lanTraders,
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
    history: [{ rate: 65, from: '2026-09-12', to: null }],
    known: [
      ['t-khanh', 'Đỗ Minh Khánh', 'MK', 1, 96.4],
      ['t-vy', 'Huỳnh Tường Vy', 'TV', 5, 71.25],
      ['t-son', 'Cao Thanh Sơn', 'TS', 2, 40.1],
      ['t-nhi', 'Mai Yến Nhi', 'YN', 4, 0, true]
    ],
    plan: { lots: 280.4, count: 34, newCount: 2, cap: 40.1 }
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
    history: [
      { rate: 72.5, from: '2026-09-15', to: null },
      { rate: 70, from: '2026-08-25', to: '2026-09-15' }
    ],
    known: [
      ['t-tuan', 'Vũ Anh Tuấn', 'AT', 2, 82.5],
      ['t-lien', 'Ngô Thị Liên', 'TL', 3, 55],
      ['t-dat', 'Bùi Tiến Đạt', 'TD', 1, 19.75]
    ],
    plan: { lots: 144.35, count: 28, newCount: 2, cap: 19.75 }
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
    history: [{ rate: 60, from: '2026-07-30', to: null }],
    known: [
      ['t-quang', 'Trịnh Văn Quang', 'VQ', 4, 61.2],
      ['t-hoa', 'Lâm Thị Hoa', 'LH', 1, 33.4],
      ['t-kiet', 'Tạ Gia Kiệt', 'GK', 2, 8.6]
    ],
    plan: { lots: 95.1, count: 21, newCount: 2, cap: 8.6 }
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
    history: [],
    known: [
      ['t-long', 'Đinh Hải Long', 'HL', 3, 52.3],
      ['t-thu', 'Kiều Anh Thư', 'AT', 5, 0, true]
    ],
    plan: { lots: 44.45, count: 7, newCount: 1, cap: 52.3 }
  }),
  // The 7 smaller branches share the remaining 203.60 lots
  buildAgent({
    id: 'f1-tung',
    name: 'Đoàn Thanh Tùng',
    shortName: 'Tùng',
    initials: 'TT',
    tone: 2,
    code: 'TUNG86',
    joinedAt: '2026-08-14',
    lots: 58.4,
    r1: 65,
    history: [{ rate: 65, from: '2026-08-14', to: null }],
    known: [],
    plan: { lots: 58.4, count: 11, newCount: 2 }
  }),
  buildAgent({
    id: 'f1-anh',
    name: 'Hồ Ngọc Ánh',
    shortName: 'Ánh',
    initials: 'NA',
    tone: 3,
    code: 'ANHHO',
    joinedAt: '2026-09-03',
    lots: 42.75,
    r1: 70,
    history: [{ rate: 70, from: '2026-09-03', to: null }],
    known: [],
    plan: { lots: 42.75, count: 9, newCount: 1 }
  }),
  buildAgent({
    id: 'f1-huy',
    name: 'Châu Gia Huy',
    shortName: 'Huy',
    initials: 'GH',
    tone: 4,
    code: 'HUYCHAU',
    joinedAt: '2026-09-21',
    lots: 35.1,
    r1: 60,
    history: [
      { rate: 60, from: '2026-10-05', to: null },
      { rate: 55, from: '2026-09-21', to: '2026-10-05' }
    ],
    known: [],
    plan: { lots: 35.1, count: 7, newCount: 1 }
  }),
  buildAgent({
    id: 'f1-phuoc',
    name: 'Nguyễn Hữu Phước',
    shortName: 'Phước',
    initials: 'HP',
    tone: 5,
    code: 'PHUOC88',
    joinedAt: '2026-10-08',
    lots: 27.3,
    r1: 65,
    history: [{ rate: 65, from: '2026-10-08', to: null }],
    known: [],
    plan: { lots: 27.3, count: 6, newCount: 1 }
  }),
  buildAgent({
    id: 'f1-chi',
    name: 'Lương Thị Kim Chi',
    shortName: 'Chi',
    initials: 'KC',
    tone: 1,
    code: 'KIMCHI',
    joinedAt: '2026-10-15',
    lots: 21.85,
    r1: 70,
    history: [{ rate: 70, from: '2026-10-15', to: null }],
    known: [],
    plan: { lots: 21.85, count: 5, newCount: 1 }
  }),
  buildAgent({
    id: 'f1-vinh',
    name: 'Dương Quang Vinh',
    shortName: 'Vinh',
    initials: 'QV',
    tone: 2,
    code: 'VINHDQ',
    joinedAt: '2026-10-29',
    lots: 12.6,
    r1: null,
    history: [],
    known: [],
    plan: { lots: 12.6, count: 3, newCount: 0 }
  }),
  buildAgent({
    id: 'f1-my',
    name: 'Mạc Thảo My',
    shortName: 'My',
    initials: 'TM',
    tone: 3,
    code: 'MYMAC',
    joinedAt: '2026-11-09',
    lots: 5.6,
    r1: null,
    history: [],
    known: [],
    plan: { lots: 5.6, count: 1, newCount: 0 }
  })
];

/* ---------- Unlinked traders (F0 keeps 100%) ---------- */

function buildUnlinked(count: number, newCount: number, totalLots: number): UnlinkedTrader[] {
  const rng = seeded(hashString('unlinked'));
  const weights = Array.from({ length: count }, (_, i) =>
    i < count - newCount ? Math.pow(rng(), 2) + 0.05 : 0
  );
  const lots = splitLots(totalLots, weights, Infinity);
  const list = lots.map((lot, i) => {
    const { name, initials } = nextName(rng);
    const id = `u-${i + 1}`;
    return {
      id,
      name,
      initials,
      tone: toneOf(id),
      lots: lot,
      youKeep: round2(lot * PAID_PER_LOT),
      isNew: lot === 0,
      email: emailOf(name),
      account: accountOf(id)
    };
  });
  return list.toSorted((a, b) => b.lots - a.lots);
}

const unlinked = buildUnlinked(14, 3, 38.6);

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
  agents: [lanAgent, ...others],
  unlinked,
  r1Presets: [65, 70, 72.5, 75],
  defaultAgentId: lanAgent.id
};
