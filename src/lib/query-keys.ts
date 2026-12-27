import type { QueryClient } from '@tanstack/react-query';
import { getQueryClient } from './query-client';

/**
 * Centralized React Query Key Factory for the entire application.
 * All feature queries and mutations should reference keys defined here.
 */
export const QUERY_KEYS = {
  wallet: {
    all: ['wallet'] as const,
    balances: (tenantId?: string, userId?: string) =>
      [...QUERY_KEYS.wallet.all, 'balances', tenantId ?? 'default', userId ?? 'me'] as const,
    wallets: (tenantId?: string, userId?: string) =>
      tenantId
        ? ([...QUERY_KEYS.wallet.all, 'payout-wallets', tenantId, userId ?? 'me'] as const)
        : ([...QUERY_KEYS.wallet.all, 'payout-wallets'] as const),
    withdrawals: (tenantId?: string, userId?: string, page?: number) =>
      tenantId
        ? ([
            ...QUERY_KEYS.wallet.all,
            'withdrawals',
            tenantId,
            userId ?? 'me',
            ...(page !== undefined ? [page] : [])
          ] as const)
        : ([...QUERY_KEYS.wallet.all, 'withdrawals'] as const),
    limits: (tenantId?: string) =>
      [...QUERY_KEYS.wallet.all, 'limits', tenantId ?? 'default'] as const,
    autoWithdraw: (tenantId?: string, userId?: string) =>
      tenantId
        ? ([...QUERY_KEYS.wallet.all, 'auto-withdraw', tenantId, userId ?? 'me'] as const)
        : ([...QUERY_KEYS.wallet.all, 'auto-withdraw'] as const),
    ledger: (page: number) => [...QUERY_KEYS.wallet.all, 'ledger', page] as const
  },

  kyc: {
    all: ['kyc'] as const,
    state: () => [...QUERY_KEYS.kyc.all, 'state'] as const
  },

  trades: {
    all: ['trades'] as const,
    earnings: (userId: string | undefined, days: number) =>
      [...QUERY_KEYS.trades.all, 'earnings', userId ?? 'me', days] as const
  },

  support: {
    all: ['support'] as const,
    list: (page: number) => [...QUERY_KEYS.support.all, 'list', page] as const,
    detail: (ticketId: string) => [...QUERY_KEYS.support.all, 'detail', ticketId] as const
  },

  network: {
    all: ['network'] as const,
    overview: (tenantId?: string, userId?: string) =>
      tenantId
        ? ([...QUERY_KEYS.network.all, 'overview', tenantId, userId ?? 'me'] as const)
        : ([...QUERY_KEYS.network.all, 'overview'] as const),
    branch: (tenantId?: string, userId?: string) =>
      tenantId
        ? ([...QUERY_KEYS.network.all, 'branch', tenantId, userId ?? 'me'] as const)
        : ([...QUERY_KEYS.network.all, 'branch'] as const),
    history: (tenantId?: string, parentId?: string) =>
      tenantId
        ? ([...QUERY_KEYS.network.all, 'history', tenantId, parentId ?? 'me'] as const)
        : ([...QUERY_KEYS.network.all, 'history'] as const)
  },

  payout: {
    all: ['payout'] as const,
    detail: (withdrawalId: string) => [...QUERY_KEYS.payout.all, 'detail', withdrawalId] as const,
    hotWallet: () => [...QUERY_KEYS.payout.all, 'hot-wallet'] as const
  },

  notifications: {
    all: ['notifications'] as const,
    list: () => [...QUERY_KEYS.notifications.all, 'list'] as const,
    // Outside `all`, so reading a notification does not reload it
    preferences: () => ['notification-preferences'] as const
  },

  exchange: {
    all: ['brokers'] as const,
    list: () => [...QUERY_KEYS.exchange.all, 'list'] as const,
    metrics: (brokerSlug: string | null, nodeId?: string, period: string = 'day') =>
      [
        ...QUERY_KEYS.exchange.all,
        'metrics',
        brokerSlug ?? 'all',
        nodeId ?? 'root',
        period
      ] as const,
    tree: (brokerSlug: string | null) =>
      [...QUERY_KEYS.exchange.all, 'tree', brokerSlug ?? 'all'] as const,
    transactions: (
      brokerSlug: string | null,
      nodeId?: string,
      period: string = 'day',
      search: string = '',
      page: number = 1
    ) =>
      [
        ...QUERY_KEYS.exchange.all,
        'transactions',
        brokerSlug ?? 'all',
        nodeId ?? 'root',
        period,
        search,
        page
      ] as const
  },

  overview: {
    all: ['analytics'] as const,
    overview: () => [...QUERY_KEYS.overview.all, 'overview'] as const,
    metrics: () => [...QUERY_KEYS.overview.all, 'metrics'] as const,
    profitByExchange: () => [...QUERY_KEYS.overview.all, 'profit-by-exchange'] as const,
    volumeByExchange: () => [...QUERY_KEYS.overview.all, 'volume-by-exchange'] as const
  },

  ai: {
    all: ['ai'] as const,
    tradeActivity: (period: string, tenantId?: string, userId?: string) =>
      [
        ...QUERY_KEYS.ai.all,
        'trade-activity',
        period,
        tenantId ?? 'default',
        userId ?? 'me'
      ] as const,
    briefing: (tier: string, period: string, locale: string, tenantId?: string, userId?: string) =>
      [
        ...QUERY_KEYS.ai.all,
        'briefing',
        tier,
        period,
        locale,
        tenantId ?? 'default',
        userId ?? 'me'
      ] as const
  }
} as const;

/**
 * Centralized Invalidation & Refetch Trigger Helpers.
 * Call these functions from mutations, UI actions, or event listeners.
 */
export const queryTriggers = {
  invalidateWallet: (client: QueryClient = getQueryClient()) =>
    client.invalidateQueries({ queryKey: QUERY_KEYS.wallet.all }),

  invalidateNotifications: (client: QueryClient = getQueryClient()) =>
    client.invalidateQueries({ queryKey: QUERY_KEYS.notifications.all }),

  invalidateNetwork: (client: QueryClient = getQueryClient()) =>
    client.invalidateQueries({ queryKey: QUERY_KEYS.network.all }),

  invalidatePayout: (withdrawalId?: string, client: QueryClient = getQueryClient()) => {
    if (withdrawalId) {
      return client.invalidateQueries({ queryKey: QUERY_KEYS.payout.detail(withdrawalId) });
    }
    return client.invalidateQueries({ queryKey: QUERY_KEYS.payout.all });
  },

  invalidateExchange: (client: QueryClient = getQueryClient()) =>
    client.invalidateQueries({ queryKey: QUERY_KEYS.exchange.all }),

  invalidateOverview: (client: QueryClient = getQueryClient()) =>
    client.invalidateQueries({ queryKey: QUERY_KEYS.overview.all }),

  invalidateAll: (client: QueryClient = getQueryClient()) => client.invalidateQueries()
};

/**
 * Event-driven cache trigger for Domain / Kafka / SSE Events.
 */
export function triggerFromDomainEvent(
  topic: string,
  client: QueryClient = getQueryClient()
): Promise<unknown> {
  switch (topic) {
    case 'broker.rebate-events':
      return Promise.all([
        queryTriggers.invalidateWallet(client),
        client.invalidateQueries({ queryKey: QUERY_KEYS.trades.all }),
        queryTriggers.invalidateOverview(client),
        queryTriggers.invalidateNotifications(client)
      ]);
    case 'withdrawals-requested':
    case 'withdrawals-status-updated':
      return Promise.all([
        queryTriggers.invalidateWallet(client),
        queryTriggers.invalidatePayout(undefined, client),
        queryTriggers.invalidateNotifications(client)
      ]);
    case 'notification-events':
      return queryTriggers.invalidateNotifications(client);
    default:
      return Promise.resolve();
  }
}

// Canonical Aliases for Backward Compatibility
export const walletKeys = QUERY_KEYS.wallet;
export const kycKeys = QUERY_KEYS.kyc;
export const tradeKeys = QUERY_KEYS.trades;
export const supportKeys = QUERY_KEYS.support;
export const networkKeys = QUERY_KEYS.network;
export const payoutKeys = QUERY_KEYS.payout;
export const notificationKeys = QUERY_KEYS.notifications;
export const exchangeKeys = QUERY_KEYS.exchange;
export const analyticsKeys = QUERY_KEYS.overview;
