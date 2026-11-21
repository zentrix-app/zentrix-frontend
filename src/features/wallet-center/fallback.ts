/**
 * ----------------------------------------------------------------------------
 * ISOLATED MOCK FALLBACK ADAPTER FOR WALLET SERVICE
 * ----------------------------------------------------------------------------
 * This module provides development and offline fallbacks when zentrix-backend-go
 * is unreachable or endpoints are in transition.
 */

import type {
  CreatePayoutWalletPayload,
  CreateWithdrawalPayload,
  CreateWithdrawalResponseDto,
  PayoutWalletDto,
  WalletBalanceDto,
  WithdrawalRecordDto
} from './types';

export const MOCK_WALLET_BALANCES: WalletBalanceDto = {
  tenantId: 'default',
  userId: 'usr-001',
  currency: 'USD',
  availableBalance: 15240.5,
  pendingBalance: 0.0,
  totalWithdrawn: 8500.0,
  updatedAt: new Date().toISOString()
};

export const MOCK_PAYOUT_WALLETS: PayoutWalletDto[] = [
  {
    id: 'pw-001',
    userId: 'user-001',
    chainType: 'EVM',
    address: '0x71C8F69c6B1512AFEF75583b28A3bAF8a9D68971',
    isDefault: true,
    createdAt: '2026-05-01T08:00:00Z'
  }
];

export const MOCK_WITHDRAWALS: WithdrawalRecordDto[] = [
  {
    id: 'wd-001',
    tenantId: 'default',
    userId: 'user-001',
    payoutWalletId: 'pw-001',
    payoutAddress: '0x71C8F69c6B1512AFEF75583b28A3bAF8a9D68971',
    amount: 5000.0,
    fee: 0,
    netAmount: 5000.0,
    currency: 'USD',
    status: 'CONFIRMED',
    txHash: '0xe8a95d40df35c7f8c057193ab4d5cf33a59bd2d9e05f013d56b4618e4ff88902',
    createdAt: '2026-05-15 14:10:00'
  },
  {
    id: 'wd-002',
    tenantId: 'default',
    userId: 'user-001',
    payoutWalletId: 'pw-001',
    payoutAddress: '0x71C8F69c6B1512AFEF75583b28A3bAF8a9D68971',
    amount: 3500.0,
    fee: 0,
    netAmount: 3500.0,
    currency: 'USD',
    status: 'CONFIRMED',
    txHash: '0x7a3d92ecf6b7c93848b57a1b3294318c4cbe8495029a1b183fbc3cf72ef13ea0',
    createdAt: '2026-05-02 09:45:00'
  },
  {
    id: 'wd-003',
    tenantId: 'default',
    userId: 'user-001',
    payoutWalletId: 'pw-001',
    payoutAddress: '0x71C8F69c6B1512AFEF75583b28A3bAF8a9D68971',
    amount: 1200.0,
    fee: 0,
    netAmount: 1200.0,
    currency: 'USD',
    status: 'BROADCAST',
    txHash: '0x4b7f329ea7c89f5bc3e284a1e94cf68bd93b5847293bcfd81ad94cfec839bf01',
    createdAt: '2026-04-20 16:30:00'
  }
];

export const walletFallbackAdapter = {
  getBalances(tenantId: string = 'default', userId: string = 'me'): WalletBalanceDto {
    return {
      ...MOCK_WALLET_BALANCES,
      tenantId,
      userId
    };
  },

  getPayoutWallets(): PayoutWalletDto[] {
    return MOCK_PAYOUT_WALLETS;
  },

  createPayoutWallet(payload: CreatePayoutWalletPayload): PayoutWalletDto {
    const newWallet: PayoutWalletDto = {
      id: `pw-${Date.now()}`,
      userId: 'user-001',
      chainType: payload.chainType,
      address: payload.address,
      isDefault: Boolean(payload.isDefault),
      createdAt: new Date().toISOString()
    };
    if (payload.isDefault) {
      MOCK_PAYOUT_WALLETS.forEach((w) => {
        w.isDefault = false;
      });
    }
    MOCK_PAYOUT_WALLETS.push(newWallet);
    return newWallet;
  },

  setDefaultPayoutWallet(walletId: string): { success: boolean; defaultWalletId: string } {
    MOCK_PAYOUT_WALLETS.forEach((w) => {
      w.isDefault = w.id === walletId;
    });
    return { success: true, defaultWalletId: walletId };
  },

  getWithdrawals(): WithdrawalRecordDto[] {
    return MOCK_WITHDRAWALS;
  },

  createWithdrawal(payload: CreateWithdrawalPayload): CreateWithdrawalResponseDto {
    const pwId = payload.payoutWalletId || payload.userWalletId || 'pw-001';
    const newRecord: WithdrawalRecordDto = {
      id: `wd-${Date.now()}`,
      tenantId: payload.tenantId || 'default',
      userId: payload.tenantUserId || 'user-001',
      payoutWalletId: pwId,
      amount: payload.amount,
      fee: 0,
      netAmount: payload.amount,
      currency: 'USD',
      status: 'REQUESTED',
      createdAt: new Date().toISOString()
    };
    MOCK_WITHDRAWALS.unshift(newRecord);
    return {
      id: newRecord.id,
      status: 'REQUESTED',
      amount: newRecord.amount,
      fee: 0,
      netAmount: newRecord.netAmount,
      payoutWalletId: pwId,
      createdAt: newRecord.createdAt
    };
  }
};
