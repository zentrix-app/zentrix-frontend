import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import { parseResponse } from '@/lib/services/parse';
import { toPayoutWallet } from './mappers';
import { payoutWalletResponseSchema } from './schema';
import type { PayoutWallet } from './types';

export class SettingsCenterService extends BaseService {
  constructor() {
    super('/api/wallet');
  }

  /** ACTIVE wallet (default first), else a pending one; failures throw so outages are not "no wallet". */
  async getPayoutWallet(
    tenantId: string,
    tenantUserId: string,
    options?: RequestOptions
  ): Promise<PayoutWallet | null> {
    const body = await this.get<unknown>(`/payout-wallets/${tenantId}/${tenantUserId}`, options);
    // Go encodes an empty slice as null
    if (body === null || body === undefined) return null;
    const parsed = parseResponse(payoutWalletResponseSchema, body, 'GET /wallet/payout-wallets');
    return toPayoutWallet(Array.isArray(parsed) ? parsed : (parsed.data ?? []));
  }
}

export const settingsCenterService = new SettingsCenterService();
