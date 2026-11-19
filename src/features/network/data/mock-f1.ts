import type { BranchOverview, BranchTrader } from '../api/types';

function trader(
  id: string,
  name: string,
  initials: string,
  tone: BranchTrader['tone'],
  lots: number,
  branchReceived: number,
  traderReceived: number,
  youKeep: number,
  extra: Partial<Pick<BranchTrader, 'isNew' | 'tradeId'>> = {}
): BranchTrader {
  return {
    id,
    name,
    initials,
    tone,
    lots,
    branchReceived,
    traderReceived,
    youKeep,
    hasTrades: lots > 0,
    isNew: extra.isNew ?? false,
    tradeId: extra.tradeId ?? null
  };
}

// F1 Trần Thị Lan on Exness, November
export const branchMock: BranchOverview = {
  stats: {
    traders: 42,
    activeTraders: 39,
    monthLots: 612.4,
    branchReceived: 3429.44,
    youKeep: 2057.66
  },
  traders: [
    trader('t-hung', 'Lê Văn Hùng', 'VH', 3, 138, 772.8, 309.12, 463.68, { tradeId: '88812345' }),
    trader('t-ha', 'Đặng Thu Hà', 'TH', 4, 64.2, 359.52, 143.81, 215.71),
    trader('t-phuc', 'Trương Văn Phúc', 'VP', 5, 48, 268.8, 107.52, 161.28),
    trader('t-ngoc', 'Tôn Nữ Hoàng Bảo Ngọc', 'BN', 1, 22.8, 127.68, 51.07, 76.61),
    trader('t-trang', 'Lý Thị Thu Trang', 'TT', 2, 12.3, 68.88, 27.55, 41.33),
    trader('t-duyen', 'Phan Thị Mỹ Duyên', 'MD', 4, 0, 0, 0, 0, { isNew: true })
  ],
  r2: 40,
  draftR2: 45,
  r2Presets: [35, 40, 45, 50],
  history: [{ rate: 40, from: '2026-10-03', to: null }],
  referral: {
    code: 'LAN2025',
    linkedThisMonth: 3
  }
};
