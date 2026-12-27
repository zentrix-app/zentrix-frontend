import { ApiError, BaseService, type RequestOptions } from '@/lib/services/base.service';
import { parseResponse } from '@/lib/services/parse';
import type { PaginationMeta } from '@/lib/services/service-types';
import { ViewPersona } from '@/lib/view-persona';
import { TRADE_CONSTANTS, TRADES_API_BASE_PATH } from './constants';
import {
  earningsSummarySchema,
  mapEarningsSummary,
  mapMyRates,
  myRatesSchema
} from './earnings-schema';
import type { EarningsSummary, MyRates } from './earnings-types';
import { mapTradeDto, mapTradeListItem } from './mappers';
import { tradeDtoSchema, tradeListDtoSchema } from './schema';
import {
  TradeFetchStatus,
  type TradeFetchResult,
  type TradeListQueryFilters,
  type TradesListFetchResult,
  type TradeViewer
} from './types';

const HTTP_UNAUTHORIZED = 401;
// 400: the ticket holds a character the gateway refuses, so no page exists for it
const NOT_FOUND_STATUSES = new Set([400, 403, 404]);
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
    message: err instanceof Error ? err.message : LOAD_FAILED_MESSAGE,
    statusCode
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

  async listTrades(
    viewer: TradeViewer | null,
    limit: number = TRADE_CONSTANTS.DEFAULT_PAGE_SIZE,
    options?: RequestOptions,
    filters?: TradeListQueryFilters
  ): Promise<TradesListFetchResult> {
    if (!viewer) return { status: TradeFetchStatus.UNAUTHORIZED };
    const path =
      viewer.tenantId && viewer.tenantUserId
        ? `/trades/${encodeURIComponent(viewer.tenantId)}/${encodeURIComponent(viewer.tenantUserId)}`
        : '/trades';

    const pageSize = filters?.pageSize ?? limit;
    const params: Record<string, string | number | boolean | undefined> = {
      ...(filters?.page !== undefined
        ? { page: filters.page, page_size: pageSize }
        : { limit: pageSize }),
      ...(filters?.type ? { type: filters.type } : {}),
      ...(filters?.traderId ? { traderId: filters.traderId } : {}),
      ...(filters?.agentId ? { agentId: filters.agentId } : {}),
      ...(filters?.account ? { account: filters.account } : {}),
      ...(filters?.search ? { search: filters.search } : {}),
      ...(filters?.from ? { from: filters.from } : {}),
      ...(filters?.to ? { to: filters.to } : {})
    };

    try {
      const data = await this.get<unknown>(path, params, options);
      if (!data) return { status: TradeFetchStatus.OK, trades: [] };
      const pagination =
        typeof data === 'object' && data !== null && 'pagination' in data
          ? (data as { pagination?: PaginationMeta }).pagination
          : undefined;
      const items = parseResponse(tradeListDtoSchema, data, 'trades list');
      return {
        status: TradeFetchStatus.OK,
        trades: items.map(mapTradeListItem),
        ...(pagination ? { pagination } : {})
      };
    } catch (err) {
      const statusCode = err instanceof ApiError ? err.statusCode : undefined;
      if (statusCode === HTTP_UNAUTHORIZED) return { status: TradeFetchStatus.UNAUTHORIZED };
      return {
        status: TradeFetchStatus.ERROR,
        message: err instanceof Error ? err.message : LOAD_FAILED_MESSAGE,
        statusCode
      };
    }
  }

  /** GET /earnings/summary: the caller's own money of trades closed in the period; 0 days = all time. */
  async getEarningsSummary(days: number, options?: RequestOptions): Promise<EarningsSummary> {
    const data = await this.get<unknown>('/earnings/summary', { days }, options);
    return mapEarningsSummary(parseResponse(earningsSummarySchema, data, 'earnings summary'));
  }

  /** GET /agreements/mine: the rates the caller receives and gives. */
  async getMyRates(options?: RequestOptions): Promise<MyRates> {
    const data = await this.get<unknown>('/agreements/mine', options);
    return mapMyRates(parseResponse(myRatesSchema, data, 'own rates'));
  }
}

export const tradesService = new TradesService();
