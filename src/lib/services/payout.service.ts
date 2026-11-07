import {
  getMockPayoutDetail,
  getMockRetryPayout,
  MOCK_HOT_WALLET_BALANCE
} from '@/features/payout/api/mock';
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
        return getMockPayoutDetail(withdrawalId);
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
        return MOCK_HOT_WALLET_BALANCE;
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
        return getMockRetryPayout(withdrawalId);
      }
      throw err;
    }
  }
}

export const payoutService = new PayoutService();
