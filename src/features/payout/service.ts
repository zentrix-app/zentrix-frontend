import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import { parseResponse } from '@/lib/services/parse';
import { toHotWalletBalance, toPayoutDetail } from './mappers';
import { hotWalletBalanceDtoSchema, payoutDetailWireSchema } from './schema';
import type { HotWalletBalanceDto, PayoutDetailDto } from './types';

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
    const wire = parseResponse(payoutDetailWireSchema, unwrapData(res), 'GET /payouts/:id');
    return toPayoutDetail(wire);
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
}

function unwrapData(res: unknown): unknown {
  if (typeof res === 'object' && res !== null && 'data' in res && res.data != null) return res.data;
  return res;
}

export const payoutService = new PayoutService();
