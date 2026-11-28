import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import { parseResponse } from '@/lib/services/parse';
import { toHotWalletBalance } from './mappers';
import {
  hotWalletBalanceDtoSchema,
  payoutDetailDtoSchema,
  retryPayoutResponseDtoSchema
} from './schema';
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
    const res = await this.get<unknown>(`/${withdrawalId}`, options);
    return parseResponse(payoutDetailDtoSchema, res, 'GET /payouts/:id');
  }

  /**
   * Query admin hot-wallet EVM balance
   * Matches Go backend: GET /api/v1/payouts/hot-wallet/balance
   */
  async getHotWalletBalance(options?: RequestOptions): Promise<HotWalletBalanceDto> {
    const res = await this.get<unknown>('/hot-wallet/balance', options);
    const dto = parseResponse(
      hotWalletBalanceDtoSchema,
      unwrapData(res),
      'GET /payouts/hot-wallet/balance'
    );
    return toHotWalletBalance(dto);
  }

  /**
   * Admin retry for a failed payout
   */
  async retryPayout(
    withdrawalId: string,
    options?: RequestOptions
  ): Promise<RetryPayoutResponseDto> {
    const res = await this.post<unknown>(`/${withdrawalId}/retry`, {}, options);
    return parseResponse(retryPayoutResponseDtoSchema, res, 'POST /payouts/:id/retry');
  }
}

function unwrapData(res: unknown): unknown {
  if (typeof res === 'object' && res !== null && 'data' in res && res.data != null) return res.data;
  return res;
}

export const payoutService = new PayoutService();
