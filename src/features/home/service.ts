import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import { parseResponse } from '@/lib/services/parse';
import { ACTIVE_TENANT } from '@/config/tenant';
import {
  BALANCES_ENDPOINT,
  BALANCES_PARSE_CONTEXT,
  DEFAULT_GREETING_NAMES,
  DEMO_TENANT_USER_IDS,
  HOME_API_BASE_PATH,
  OVERVIEW_ENDPOINT,
  OVERVIEW_PARSE_CONTEXT
} from './constants';
import {
  mapF0Overview,
  mapF1Overview,
  mapF2Overview,
  mapF2UnlinkedOverview
} from './overview-mappers';
import { balancesResponseSchema, overviewResponseSchema, type OverviewDto } from './schema';
import type { F1HomeOverview, F2HomeOverview, F2UnlinkedHomeOverview, HomeOverview } from './types';

export class HomeService extends BaseService {
  constructor() {
    super(HOME_API_BASE_PATH);
  }

  /** Overview reads are non-fatal: a failed request yields `null`, which maps to the empty view. */
  private async fetchOverview(
    tenantId: string,
    tenantUserId: string,
    options?: RequestOptions
  ): Promise<OverviewDto | null> {
    try {
      const raw = await this.get<unknown>(
        `${OVERVIEW_ENDPOINT}/${tenantId}/${tenantUserId}`,
        options
      );
      return parseResponse(overviewResponseSchema, raw, OVERVIEW_PARSE_CONTEXT);
    } catch {
      return null;
    }
  }

  async getOverviewF0(
    tenantId: string = ACTIVE_TENANT.id,
    tenantUserId: string = DEMO_TENANT_USER_IDS.F0,
    options?: RequestOptions
  ): Promise<HomeOverview> {
    const dto = await this.fetchOverview(tenantId, tenantUserId, options);
    return mapF0Overview(dto, DEFAULT_GREETING_NAMES.F0);
  }

  async getOverviewF1(
    tenantId: string = ACTIVE_TENANT.id,
    tenantUserId: string = DEMO_TENANT_USER_IDS.F1,
    options?: RequestOptions
  ): Promise<F1HomeOverview> {
    const dto = await this.fetchOverview(tenantId, tenantUserId, options);
    return mapF1Overview(dto, DEFAULT_GREETING_NAMES.F1);
  }

  async getOverviewF2(
    tenantId: string = ACTIVE_TENANT.id,
    tenantUserId: string = DEMO_TENANT_USER_IDS.F2,
    options?: RequestOptions
  ): Promise<F2HomeOverview> {
    const dto = await this.fetchOverview(tenantId, tenantUserId, options);
    return mapF2Overview(dto, DEFAULT_GREETING_NAMES.F2);
  }

  async getOverviewF2Unlinked(
    tenantId: string = ACTIVE_TENANT.id,
    tenantUserId: string = DEMO_TENANT_USER_IDS.F2_UNLINKED,
    options?: RequestOptions
  ): Promise<F2UnlinkedHomeOverview> {
    try {
      const raw = await this.get<unknown>(
        `${BALANCES_ENDPOINT}/${tenantId}/${tenantUserId}`,
        options
      );
      const dto = parseResponse(balancesResponseSchema, raw, BALANCES_PARSE_CONTEXT);
      return mapF2UnlinkedOverview(dto, DEFAULT_GREETING_NAMES.F2);
    } catch {
      return mapF2UnlinkedOverview(null, DEFAULT_GREETING_NAMES.F2);
    }
  }
}

export const homeService = new HomeService();
