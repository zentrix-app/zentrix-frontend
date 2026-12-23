import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import { parseResponse } from '@/lib/services/parse';
import {
  BALANCES_ENDPOINT,
  BALANCES_PARSE_CONTEXT,
  HOME_API_BASE_PATH,
  HOME_MONTH_TRADES_LIMIT,
  HOME_RECENT_TRADES_LIMIT,
  OVERVIEW_ENDPOINT,
  OVERVIEW_PARSE_CONTEXT,
  TRADES_ENDPOINT,
  TRADES_PARSE_CONTEXT
} from './constants';
import {
  mapF0Overview,
  mapF1Overview,
  mapF2Overview,
  mapF2UnlinkedOverview
} from './overview-mappers';
import {
  balancesResponseSchema,
  overviewResponseSchema,
  tradesResponseSchema,
  type BalancesDto,
  type OverviewDto,
  type TradeItemDto
} from './schema';
import type { F1HomeOverview, F2HomeOverview, F2UnlinkedHomeOverview, HomeOverview } from './types';

// An empty body must fail too, or it would show as zero balances and totals
function requirePayload<T>(payload: T | null, context: string): T {
  if (payload === null) throw new Error(`Empty ${context}`);
  return payload;
}

// Errors propagate so the views show an error state instead of invented figures
export class HomeService extends BaseService {
  constructor() {
    super(HOME_API_BASE_PATH);
  }

  private async getOverview(
    tenantId: string,
    tenantUserId: string,
    options?: RequestOptions
  ): Promise<OverviewDto> {
    const raw = await this.get<unknown>(
      `${OVERVIEW_ENDPOINT}/${tenantId}/${tenantUserId}`,
      options
    );
    return requirePayload(
      parseResponse(overviewResponseSchema, raw, OVERVIEW_PARSE_CONTEXT),
      OVERVIEW_PARSE_CONTEXT
    );
  }

  private async getBalance(
    tenantId: string,
    tenantUserId: string,
    options?: RequestOptions
  ): Promise<BalancesDto> {
    const raw = await this.get<unknown>(
      `${BALANCES_ENDPOINT}/${tenantId}/${tenantUserId}`,
      options
    );
    return requirePayload(
      parseResponse(balancesResponseSchema, raw, BALANCES_PARSE_CONTEXT),
      BALANCES_PARSE_CONTEXT
    );
  }

  private async getTrades(
    tenantId: string,
    tenantUserId: string,
    limit: number,
    options?: RequestOptions
  ): Promise<TradeItemDto[] | null> {
    const raw = await this.get<unknown>(
      `${TRADES_ENDPOINT}/${tenantId}/${tenantUserId}`,
      { limit },
      options
    );
    return parseResponse(tradesResponseSchema, raw, TRADES_PARSE_CONTEXT);
  }

  async getOverviewF0(
    tenantId: string,
    tenantUserId: string,
    options?: RequestOptions
  ): Promise<HomeOverview> {
    const [dto, balance] = await Promise.all([
      this.getOverview(tenantId, tenantUserId, options),
      this.getBalance(tenantId, tenantUserId, options)
    ]);
    return mapF0Overview(dto, balance);
  }

  async getOverviewF1(
    tenantId: string,
    tenantUserId: string,
    options?: RequestOptions
  ): Promise<F1HomeOverview> {
    const [dto, balance] = await Promise.all([
      this.getOverview(tenantId, tenantUserId, options),
      this.getBalance(tenantId, tenantUserId, options)
    ]);
    return mapF1Overview(dto, balance);
  }

  async getOverviewF2(
    tenantId: string,
    tenantUserId: string,
    options?: RequestOptions
  ): Promise<F2HomeOverview> {
    const [dto, balance, trades] = await Promise.all([
      this.getOverview(tenantId, tenantUserId, options),
      this.getBalance(tenantId, tenantUserId, options),
      this.getTrades(tenantId, tenantUserId, HOME_RECENT_TRADES_LIMIT, options)
    ]);
    return mapF2Overview(dto, balance, trades);
  }

  async getOverviewF2Unlinked(
    tenantId: string,
    tenantUserId: string,
    options?: RequestOptions
  ): Promise<F2UnlinkedHomeOverview> {
    const [balance, trades] = await Promise.all([
      this.getBalance(tenantId, tenantUserId, options),
      this.getTrades(tenantId, tenantUserId, HOME_MONTH_TRADES_LIMIT, options)
    ]);
    return mapF2UnlinkedOverview(balance, trades);
  }
}

export const homeService = new HomeService();
