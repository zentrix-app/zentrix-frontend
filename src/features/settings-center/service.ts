import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import { parseResponse } from '@/lib/services/parse';
import { toPayoutWallet } from './mappers';
import { payoutWalletResponseSchema } from './schema';
import type { PayoutWallet } from './types';

export class SettingsCenterService extends BaseService {
  constructor() {
    super('/api/wallet');
  }

  /** Default payout wallet of a tenant user; null when none exists or the lookup fails. */
  async getPayoutWallet(
    tenantId: string,
    tenantUserId: string,
    options?: RequestOptions
  ): Promise<PayoutWallet | null> {
    try {
      const body = await this.get<unknown>(`/payout-wallets/${tenantId}/${tenantUserId}`, options);
      const parsed = parseResponse(payoutWalletResponseSchema, body, 'GET /wallet/payout-wallets');
      return toPayoutWallet(Array.isArray(parsed) ? parsed : parsed.data);
    } catch {
      return null;
    }
  }
}

export const settingsCenterService = new SettingsCenterService();
