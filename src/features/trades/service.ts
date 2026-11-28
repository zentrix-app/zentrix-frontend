import { ApiError, BaseService, type RequestOptions } from '@/lib/services/base.service';
import { parseResponse } from '@/lib/services/parse';
import { ViewPersona } from '@/lib/view-persona';
import { TRADES_API_BASE_PATH } from './constants';
import { mapTradeDto } from './mappers';
import { tradeDtoSchema } from './schema';
import { TradeFetchStatus, type TradeFetchResult, type TradeViewer } from './types';

const HTTP_UNAUTHORIZED = 401;
const NOT_FOUND_STATUSES = new Set([403, 404]);
const LOAD_FAILED_MESSAGE = 'Failed to load trade';

function toFetchFailure(err: unknown): TradeFetchResult {
  const statusCode = err instanceof ApiError ? err.statusCode : undefined;
  if (statusCode === HTTP_UNAUTHORIZED) return { status: TradeFetchStatus.UNAUTHORIZED };
  // Out-of-scope trades (403) are indistinguishable from missing ones for the viewer
  if (statusCode && NOT_FOUND_STATUSES.has(statusCode)) {
    return { status: TradeFetchStatus.NOT_FOUND };
  }
  return {
    status: TradeFetchStatus.ERROR,
    message: err instanceof Error ? err.message : LOAD_FAILED_MESSAGE
  };
}

export class TradesService extends BaseService {
  constructor() {
    super(TRADES_API_BASE_PATH);
  }

  async getTrade(
    ticket: string,
    viewer: TradeViewer | null,
    persona: ViewPersona = ViewPersona.F0,
    options?: RequestOptions
  ): Promise<TradeFetchResult> {
    if (!viewer) return { status: TradeFetchStatus.UNAUTHORIZED };
    const safeTicket = encodeURIComponent(ticket);
    // Without tenant claims the backend resolves scope from the token
    const path =
      viewer.tenantId && viewer.tenantUserId
        ? `/trades/${encodeURIComponent(viewer.tenantId)}/${encodeURIComponent(viewer.tenantUserId)}/${safeTicket}`
        : `/trades/${safeTicket}`;

    try {
      const data = await this.get<unknown>(path, options);
      if (!data) return { status: TradeFetchStatus.NOT_FOUND };
      const trade = mapTradeDto(parseResponse(tradeDtoSchema, data, 'trade detail'), persona);
      return { status: TradeFetchStatus.OK, trade };
    } catch (err) {
      return toFetchFailure(err);
    }
  }
}

export const tradesService = new TradesService();
