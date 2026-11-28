import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import { parseResponse } from '@/lib/services/parse';
import { ACTIVE_TENANT } from '@/config/tenant';
import { ViewPersona } from '@/lib/view-persona';
import { DEFAULT_USER_IDS, TRADES_API_BASE_PATH } from './constants';
import { mapTradeDto } from './mappers';
import { tradeDtoSchema } from './schema';
import type { TradeView } from './types';

export class TradesService extends BaseService {
  constructor() {
    super(TRADES_API_BASE_PATH);
  }

  async getTrade(
    ticket: string,
    persona: ViewPersona = ViewPersona.F0,
    tenantId: string = ACTIVE_TENANT.id,
    tenantUserId?: string,
    options?: RequestOptions
  ): Promise<TradeView | null> {
    const userId = tenantUserId || DEFAULT_USER_IDS[persona];
    try {
      const data = await this.get<unknown>(`/trades/${tenantId}/${userId}/${ticket}`, options);
      if (!data) return null;
      return mapTradeDto(parseResponse(tradeDtoSchema, data, 'trade detail'), persona);
    } catch {
      return null;
    }
  }
}

export const tradesService = new TradesService();
