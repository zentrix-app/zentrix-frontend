import type { PendingBalance } from '@/lib/types/balance';

export const mockPendingBalances: PendingBalance[] = [
  {
    walletAddress: '0x1234...abcd',
    brokerId: 'exness',
    brokerName: 'Exness',
    tier: 'f0',
    pendingCount: 15,
    totalGross: 5000,
    totalFee: 750,
    totalNet: 4250,
    nextExpiry: '2026-10-01T00:00:00Z',
  },
  {
    walletAddress: '0x5678...efgh',
    brokerId: 'exness',
    brokerName: 'Exness',
    tier: 'f1',
    pendingCount: 8,
    totalGross: 1500,
    totalFee: 225,
    totalNet: 1275,
    nextExpiry: '2026-08-15T00:00:00Z',
  },
  {
    walletAddress: '0xabcd...ijkl',
    brokerId: 'icmarkets',
    brokerName: 'IC Markets',
    tier: 'f2',
    pendingCount: 3,
    totalGross: 300,
    totalFee: 45,
    totalNet: 255,
    nextExpiry: '2026-07-01T00:00:00Z',
  },
];