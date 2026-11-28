import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import { parseResponse } from '@/lib/services/parse';
import { ACTIVE_TENANT } from '@/config/tenant';
import {
  DEFAULT_TENANT_USER_ID,
  DEFAULT_TRANSACTIONS_LIMIT,
  DEFAULT_TRANSACTIONS_PAGE,
  LEGACY_ENDPOINTS,
  METRICS_LABEL,
  WALLET_ENDPOINTS
} from './constants';
import {
  buildDailyChart,
  filterByNode,
  filterBySearch,
  mapTradeToTransaction
} from './transaction-mappers';
import { mapAnalyticsOverview, mapLegacyTree, mapWalletTree, toExchangeCard } from './mappers';
import {
  analyticsOverviewSchema,
  brokersSchema,
  legacyMetricsSchema,
  legacyTransactionsSchema,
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
const EMPTY_METRICS: MetricsResponse = {
  stats: { volume: 0, rebate: 0, label: METRICS_LABEL.EMPTY },
  chart: []
};
const EMPTY_TRANSACTIONS: TransactionsResponse = { transactions: [], chart: [] };

interface TenantScope {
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
function buildParams(
  base: Record<string, string>,
  optional: Record<string, string | null | undefined>
): URLSearchParams {
  const params = new URLSearchParams(base);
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
    parentId?: string,
    options?: RequestOptions,
    tenantId: string = ACTIVE_TENANT.id,
    tenantUserId: string = DEFAULT_TENANT_USER_ID
  ): Promise<TreeResponse> {
    try {
      const path = walletPath(WALLET_ENDPOINTS.TREE, { tenantId, tenantUserId });
      const body = await this.get<unknown>(path, options);
      return mapWalletTree(parseResponse(walletTreeSchema, unwrapData(body), 'wallet tree'));
    } catch {
      // Non-fatal fallback
    }

    try {
      const params = buildParams({}, { brokerSlug, parentId });
      const raw = await this.get<unknown>(`${LEGACY_ENDPOINTS.TREE}?${params}`);
      return mapLegacyTree(parseResponse(legacyTreeSchema, raw, 'legacy tree'));
    } catch {
      return EMPTY_TREE;
    }
  }

  /** Stats + chart for a node or the full tree. */
  async getMetrics(
    brokerSlug: string | null,
    nodeId: string | undefined,
    period: Period,
    options?: RequestOptions,
    tenantId: string = ACTIVE_TENANT.id,
    tenantUserId: string = DEFAULT_TENANT_USER_ID
  ): Promise<MetricsResponse> {
    try {
      const path = walletPath(WALLET_ENDPOINTS.ANALYTICS_OVERVIEW, { tenantId, tenantUserId });
      const body = await this.get<unknown>(path, options);
      const metrics = mapAnalyticsOverview(
        parseResponse(analyticsOverviewSchema, body, 'analytics overview')
      );
      if (metrics) return metrics;
    } catch {
      // Non-fatal fallback
    }

    try {
      const params = buildParams({ period }, { brokerSlug, nodeId });
      const raw = await this.get<unknown>(`${LEGACY_ENDPOINTS.METRICS}?${params}`, options);
      return parseResponse(legacyMetricsSchema, raw, 'legacy metrics');
    } catch {
      return EMPTY_METRICS;
    }
  }

  /** Rebate transactions with search and pagination. */
  async getTransactions(
    brokerSlug: string | null,
    nodeId: string | undefined,
    period: Period,
    search?: string,
    page: number = DEFAULT_TRANSACTIONS_PAGE,
    limit: number = DEFAULT_TRANSACTIONS_LIMIT,
    options?: RequestOptions,
    tenantId: string = ACTIVE_TENANT.id,
    tenantUserId: string = DEFAULT_TENANT_USER_ID
  ): Promise<TransactionsResponse> {
    try {
      const path = walletPath(WALLET_ENDPOINTS.TRADES, { tenantId, tenantUserId });
      const body = await this.get<unknown>(path, options);
      const trades = parseResponse(tradesSchema, unwrapData(body), 'wallet trades');
      if (trades.length > 0) {
        const transactions = filterBySearch(
          filterByNode(trades.map(mapTradeToTransaction), nodeId),
          search
        );
        return { transactions, chart: buildDailyChart(transactions) };
      }
    } catch {
      // Non-fatal fallback
    }

    try {
      const params = buildParams(
        { period, page: String(page), limit: String(limit) },
        { brokerSlug, nodeId, search }
      );
      const raw = await this.get<unknown>(`${LEGACY_ENDPOINTS.REBATES}?${params}`, options);
      return parseResponse(legacyTransactionsSchema, raw, 'legacy transactions');
    } catch {
      return EMPTY_TRANSACTIONS;
    }
  }
}

export const brokerService = new BrokerService();
