import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import { parseResponse } from '@/lib/services/parse';
import { WALLET_ENDPOINTS } from './constants';
import { buildDailyChart, filterByNode, filterBySearch, mapTrades } from './transaction-mappers';
import { mapAnalyticsOverview, mapWalletTree } from './mappers';
import { analyticsOverviewSchema, tradesSchema, walletTreeSchema } from './schema';
import type { MetricsResponse, Period, TransactionsResponse, TreeResponse } from './types';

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

export class BrokerService extends BaseService {
  constructor() {
    super('/api/wallet');
  }

  /** Referral tree from wallet-svc; resolves to empty tree on failure. */
  async getTree(
    _brokerSlug: string | null,
    _parentId: string | undefined,
    options: RequestOptions | undefined,
    scope: TenantScope
  ): Promise<TreeResponse> {
    try {
      const body = await this.get<unknown>(walletPath(WALLET_ENDPOINTS.TREE, scope), options);
      return mapWalletTree(parseResponse(walletTreeSchema, unwrapData(body), 'wallet tree'));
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
    now: Date = new Date(),
    allowedNodeIds?: ReadonlySet<string>
  ): Promise<TransactionsResponse> {
    const offset = (Math.max(1, page) - 1) * limit;
    const body = await this.get<unknown>(
      walletPath(WALLET_ENDPOINTS.TRADES, scope),
      { limit, offset },
      options
    );
    const trades = parseResponse(tradesSchema, unwrapData(body), 'wallet trades');
    const transactions = filterBySearch(
      filterByNode(mapTrades(trades, period, now), nodeId, allowedNodeIds),
      search
    );
    return { transactions, chart: buildDailyChart(transactions) };
  }
}

export const brokerService = new BrokerService();
