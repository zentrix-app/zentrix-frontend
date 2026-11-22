import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import type { HotWalletBalanceDto, PayoutDetailDto, RetryPayoutResponseDto } from './types';

export class PayoutService extends BaseService {
  constructor() {
    super('/api/payout');
  }

  /**
   * Query status of an on-chain payout
   * Matches Go backend: GET /api/v1/payouts/:withdrawal_id
   */
  async getPayoutStatus(withdrawalId: string, options?: RequestOptions): Promise<PayoutDetailDto> {
    return await this.get<PayoutDetailDto>(`/${withdrawalId}`, options);
  }

  /**
   * Query admin hot-wallet EVM balance
   * Matches Go backend: GET /api/v1/payouts/hot-wallet/balance
   */
  async getHotWalletBalance(options?: RequestOptions): Promise<HotWalletBalanceDto> {
    const res = await this.get<any>('/hot-wallet/balance', options);
    const data = res?.data ?? res;
    const addr =
      typeof data.address === 'string' && data.address.startsWith('0x')
        ? data.address
        : '0x0000000000000000000000000000000000000000';
    return {
      chainType: 'EVM',
      address: addr,
      balance: Number(data.balance ?? data.token_usdt ?? 0),
      currency: data.currency || 'USDT',
      updatedAt: data.updated_at || new Date().toISOString()
    };
  }

  /**
   * Admin retry for a failed payout
   */
  async retryPayout(
    withdrawalId: string,
    options?: RequestOptions
  ): Promise<RetryPayoutResponseDto> {
    return await this.post<RetryPayoutResponseDto>(`/${withdrawalId}/retry`, {}, options);
  }
}

export const payoutService = new PayoutService();
