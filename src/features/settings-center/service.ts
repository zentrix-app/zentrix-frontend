import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import { parseResponse } from '@/lib/services/parse';
import type { PaginatedResult } from '@/lib/services/service-types';
import { LEDGER_PAGE_SIZE } from './constants';
import { toLedgerEntry } from './mappers';
import { ledgerWireSchema } from './schema';
import type { LedgerEntry } from './types';

export class SettingsCenterService extends BaseService {
  constructor() {
    super('/api/wallet');
  }

  /** GET /api/v1/wallet/ledger: the caller's own balance changes, newest first */
  async getLedger(
    page: number,
    pageSize: number = LEDGER_PAGE_SIZE,
    options?: RequestOptions
  ): Promise<PaginatedResult<LedgerEntry>> {
    const res = await this.getPaginated<unknown>('/ledger', { page, page_size: pageSize }, options);
    // Go encodes an empty slice as null
    const rows = parseResponse(ledgerWireSchema, res.data ?? [], 'GET /wallet/ledger');
    return { data: rows.map(toLedgerEntry), pagination: res.pagination };
  }
}

export const settingsCenterService = new SettingsCenterService();
