import { payoutFallbackAdapter } from '@/features/payout/api/fallback';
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
   * Matches Go backend: GET /api/v1/payouts/:withdrawal_id
   */
  async getPayoutStatus(withdrawalId: string): Promise<PayoutDetailDto> {
    try {
      return await this.get<PayoutDetailDto>(`/${withdrawalId}`);
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        return payoutFallbackAdapter.getPayoutStatus(withdrawalId);
      }
      throw err;
    }
  }

  /**
   * Query admin hot-wallet EVM balance
   * Matches Go backend: GET /api/v1/payouts/hot-wallet/balance
   */
  async getHotWalletBalance(): Promise<HotWalletBalanceDto> {
    try {
      return await this.get<HotWalletBalanceDto>('/hot-wallet/balance');
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        return payoutFallbackAdapter.getHotWalletBalance();
      }
      throw err;
    }
  }

  /**
   * Admin retry for a failed payout
   * (Falls back cleanly if endpoint is not implemented on backend)
   */
  async retryPayout(withdrawalId: string): Promise<RetryPayoutResponseDto> {
    try {
      return await this.post<RetryPayoutResponseDto>(`/${withdrawalId}/retry`, {});
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        return payoutFallbackAdapter.retryPayout(withdrawalId);
      }
      throw err;
    }
  }
}

export const payoutService = new PayoutService();
