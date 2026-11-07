import {
  HotWalletBalanceDto,
  PayoutDetailDto,
  RetryPayoutResponseDto
} from '@/features/payout/api/types';
import { BaseService } from './base.service';

export class PayoutService extends BaseService {
  constructor() {
    super('/api/payout');
  }

  /**
   * Query status of an on-chain payout
   */
  async getPayoutStatus(withdrawalId: string): Promise<PayoutDetailDto> {
    try {
      return await this.get<PayoutDetailDto>(`/${withdrawalId}`);
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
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
      }
      throw err;
    }
  }

  /**
   * Query admin hot-wallet EVM balance
   */
  async getHotWalletBalance(): Promise<HotWalletBalanceDto> {
    try {
      return await this.get<HotWalletBalanceDto>('/hot-wallet/balance');
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        return {
          chainType: 'EVM',
          address: '0x1111111111111111111111111111111111111111',
          balance: 250000.0,
          currency: 'USDT',
          updatedAt: new Date().toISOString()
        };
      }
      throw err;
    }
  }

  /**
   * Admin retry for a failed payout
   */
  async retryPayout(withdrawalId: string): Promise<RetryPayoutResponseDto> {
    try {
      return await this.post<RetryPayoutResponseDto>(`/${withdrawalId}/retry`, {});
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        return {
          message: 'Payout transaction queued for broadcast',
          status: 'BROADCAST',
          withdrawalId
        };
      }
      throw err;
    }
  }
}

export const payoutService = new PayoutService();
