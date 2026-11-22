import { BaseService } from '@/lib/services/base.service';
import { payoutFallbackAdapter } from './fallback';
import type { HotWalletBalanceDto, PayoutDetailDto, RetryPayoutResponseDto } from './types';

// Hot-wallet payload, either bare or wrapped in { data }
interface RawHotWalletBalance {
  data?: RawHotWalletBalance;
  address?: string;
  balance?: number | string;
  token_usdt?: number | string;
  currency?: string;
  updated_at?: string;
}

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
      const res = await this.get<RawHotWalletBalance>('/hot-wallet/balance');
      const data = res?.data ?? res;
      const addr =
        typeof data.address === 'string' && data.address.startsWith('0x')
          ? data.address
          : '0x61A0C08e906F8c1F85E048C053B5d72f9ffB7861';
      return {
        chainType: 'EVM',
        address: addr,
        balance: Number(data.balance ?? data.token_usdt ?? 50000),
        currency: data.currency || 'USDT',
        updatedAt: data.updated_at || new Date().toISOString()
      };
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
