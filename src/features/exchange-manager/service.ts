import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import { parseResponse } from '@/lib/services/parse';
import { LEGACY_ENDPOINTS, WALLET_ENDPOINTS } from './constants';
import { buildDailyChart, filterByNode, filterBySearch, mapTrades } from './transaction-mappers';
import { mapAnalyticsOverview, mapLegacyTree, mapWalletTree, toExchangeCard } from './mappers';
import {
  analyticsOverviewSchema,
  brokersSchema,
  legacyTreeSchema,
  tradesSchema,
  walletTreeSchema
} from './schema';
import type {
  BrokersResponse,
  MetricsResponse,
  Period,
  TransactionsResponse,
  TreeResponse
} from './types';

const EMPTY_BROKERS: BrokersResponse = { brokers: [], exchangesCards: [] };
const EMPTY_TREE: TreeResponse = { nodes: [], edges: [] };

export interface TenantScope {
  tenantId: string;
  tenantUserId: string;
}

/** Wallet endpoints answer either bare or wrapped in `{ data }`. */
function unwrapData(body: unknown): unknown {
  if (typeof body === 'object' && body !== null && 'data' in body && body.data != null) {
    return body.data;
  }
  return body;
}

function walletPath(base: string, { tenantId, tenantUserId }: TenantScope): string {
  return `${base}/${tenantId}/${tenantUserId}`;
}

/** Builds query params, appending only the optional entries that have a value (in order). */
function buildParams(optional: Record<string, string | null | undefined>): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(optional)) if (value) params.set(key, value);
  return params;
}

export class BrokerService extends BaseService {
  constructor() {
    super('/api/broker');
  }

  /** GET /api/v1/brokers. Resolves to an empty result on any failure. */
  async getBrokers(options?: RequestOptions): Promise<BrokersResponse> {
    try {
      const raw = await this.get<unknown>('', options);
      const brokers = parseResponse(brokersSchema, raw, 'broker list');
      return { brokers, exchangesCards: brokers.map(toExchangeCard) };
    } catch {
      return EMPTY_BROKERS;
    }
  }

  /** Referral tree: wallet service first, legacy broker endpoint second, empty last. */
  async getTree(
    brokerSlug: string | null,
    parentId: string | undefined,
    options: RequestOptions | undefined,
    scope: TenantScope
  ): Promise<TreeResponse> {
    try {
      const body = await this.get<unknown>(walletPath(WALLET_ENDPOINTS.TREE, scope), options);
      return mapWalletTree(parseResponse(walletTreeSchema, unwrapData(body), 'wallet tree'));
    } catch {
      // Non-fatal fallback
    }

    try {
      const params = buildParams({ brokerSlug, parentId });
      const raw = await this.get<unknown>(`${LEGACY_ENDPOINTS.TREE}?${params}`);
      return mapLegacyTree(parseResponse(legacyTreeSchema, raw, 'legacy tree'));
    } catch {
      return EMPTY_TREE;
    }
  }

  // wallet-svc has no period/broker filter: fixed backend windows, volume in lots; errors surface
  async getMetrics(
    _brokerSlug: string | null,
    _nodeId: string | undefined,
    _period: Period,
    options: RequestOptions | undefined,
    scope: TenantScope
  ): Promise<MetricsResponse> {
    const path = walletPath(WALLET_ENDPOINTS.ANALYTICS_OVERVIEW, scope);
    const body = await this.get<unknown>(path, options);
    return mapAnalyticsOverview(parseResponse(analyticsOverviewSchema, body, 'analytics overview'));
  }

  // wallet-svc only paginates, so the period filter is applied to closeTime client-side
  async getTransactions(
    _brokerSlug: string | null,
    nodeId: string | undefined,
    period: Period,
    search: string | undefined,
    page: number,
    limit: number,
    options: RequestOptions | undefined,
    scope: TenantScope,
    now: Date = new Date()
  ): Promise<TransactionsResponse> {
    const offset = (Math.max(1, page) - 1) * limit;
    const body = await this.get<unknown>(
      walletPath(WALLET_ENDPOINTS.TRADES, scope),
      { limit, offset },
      options
    );
    const trades = parseResponse(tradesSchema, unwrapData(body), 'wallet trades');
    const transactions = filterBySearch(
      filterByNode(mapTrades(trades, period, now), nodeId),
      search
    );
    return { transactions, chart: buildDailyChart(transactions) };
  }
}

export const brokerService = new BrokerService();
