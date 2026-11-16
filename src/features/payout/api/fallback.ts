/**
 * ----------------------------------------------------------------------------
 * ISOLATED MOCK FALLBACK ADAPTER FOR PAYOUT SERVICE
 * ----------------------------------------------------------------------------
 * This module provides development and offline fallbacks when zentrix-backend-go
 * is unreachable. It can be easily detached when real endpoints are ready.
 */

import { HotWalletBalanceDto, PayoutDetailDto, RetryPayoutResponseDto } from './types';

export const MOCK_HOT_WALLET_BALANCE: HotWalletBalanceDto = {
  chainType: 'EVM',
  address: '0x1111111111111111111111111111111111111111',
  balance: 250000.0,
  currency: 'USDT',
  updatedAt: new Date().toISOString()
};

export const payoutFallbackAdapter = {
  getPayoutStatus(withdrawalId: string): PayoutDetailDto {
    return {
      withdrawalId,
      tenantId: 'default',
      tenantUserId: 'user-001',
      toAddress: '0x71C8F69c6B1512AFEF75583b28A3bAF8a9D68971',
      receiveAmount: 5000.0,
      currency: 'USD',
      txHash: '0xe8a95d40df35c7f8c057193ab4d5cf33a59bd2d9e05f013d56b4618e4ff88902',
      status: 'CONFIRMED',
      broadcastAt: '2026-05-15T14:10:00Z',
      confirmedAt: '2026-05-15T14:12:30Z',
      updatedAt: new Date().toISOString()
    };
  },

  getHotWalletBalance(): HotWalletBalanceDto {
    return MOCK_HOT_WALLET_BALANCE;
  },

  retryPayout(withdrawalId: string): RetryPayoutResponseDto {
    return {
      message: 'Payout transaction queued for broadcast',
      status: 'BROADCAST',
      withdrawalId
    };
  }
};
