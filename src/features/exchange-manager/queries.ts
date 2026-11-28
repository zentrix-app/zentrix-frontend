import { useQuery } from '@tanstack/react-query';
import { useAppUser } from '@/lib/auth';
import { brokerService } from './service';
import type {
  BrokersResponse,
  MetricsResponse,
  Period,
  TreeResponse,
  TransactionsResponse
} from './types';

export const exchangeKeys = {
  all: ['brokers'] as const,
  list: () => [...exchangeKeys.all, 'list'] as const,
  metrics: (brokerSlug: string | null, nodeId?: string, period: Period = 'day') =>
    [...exchangeKeys.all, 'metrics', brokerSlug ?? 'all', nodeId ?? 'root', period] as const,
  tree: (brokerSlug: string | null) => [...exchangeKeys.all, 'tree', brokerSlug ?? 'all'] as const,
  transactions: (
    brokerSlug: string | null,
    nodeId?: string,
    period: Period = 'day',
    search: string = '',
    page: number = 1
  ) =>
    [
      ...exchangeKeys.all,
      'transactions',
      brokerSlug ?? 'all',
      nodeId ?? 'root',
      period,
      search,
      page
    ] as const
};

export const EXCHANGE_TRANSACTIONS_PAGE_SIZE = 50;

export function useBrokers() {
  return useQuery<BrokersResponse>({
    queryKey: exchangeKeys.list(),
    queryFn: ({ signal }) => brokerService.getBrokers({ signal })
  });
}

export function useBrokerMetrics(
  brokerSlug: string | null,
  nodeId?: string,
  period: Period = 'day',
  enabled: boolean = true,
  tenantId?: string,
  tenantUserId?: string
) {
  const { user } = useAppUser();
  const effectiveTenantId = tenantId || user?.tenantId;
  const effectiveUserId = tenantUserId || user?.tenantUserId;

  return useQuery<MetricsResponse>({
    queryKey: [
      ...exchangeKeys.metrics(brokerSlug, nodeId, period),
      effectiveTenantId ?? 'default',
      effectiveUserId ?? 'me'
    ],
    queryFn: ({ signal }) =>
      brokerService.getMetrics(
        brokerSlug,
        nodeId,
        period,
        { signal },
        effectiveTenantId!,
        effectiveUserId!
      ),
    enabled: !!brokerSlug && enabled && !!effectiveTenantId && !!effectiveUserId
  });
}

export function useBrokerTree(
  brokerSlug: string | null,
  enabled: boolean = true,
  tenantId?: string,
  tenantUserId?: string
) {
  const { user } = useAppUser();
  const effectiveTenantId = tenantId || user?.tenantId;
  const effectiveUserId = tenantUserId || user?.tenantUserId;

  return useQuery<TreeResponse>({
    queryKey: [
      ...exchangeKeys.tree(brokerSlug),
      effectiveTenantId ?? 'default',
      effectiveUserId ?? 'me'
    ],
    queryFn: ({ signal }) =>
      brokerService.getTree(brokerSlug, undefined, { signal }, effectiveTenantId, effectiveUserId),
    enabled: !!brokerSlug && enabled
  });
}

export function useBrokerTransactions(
  brokerSlug: string | null,
  nodeId?: string,
  period: Period = 'day',
  search: string = '',
  page: number = 1,
  enabled: boolean = true,
  tenantId?: string,
  tenantUserId?: string
) {
  const { user } = useAppUser();
  const effectiveTenantId = tenantId || user?.tenantId;
  const effectiveUserId = tenantUserId || user?.tenantUserId;

  return useQuery<TransactionsResponse>({
    queryKey: [
      ...exchangeKeys.transactions(brokerSlug, nodeId, period, search, page),
      effectiveTenantId ?? 'default',
      effectiveUserId ?? 'me'
    ],
    queryFn: ({ signal }) =>
      brokerService.getTransactions(
        brokerSlug,
        nodeId,
        period,
        search,
        page,
        EXCHANGE_TRANSACTIONS_PAGE_SIZE,
        { signal },
        effectiveTenantId!,
        effectiveUserId!
      ),
    enabled: !!brokerSlug && enabled && !!effectiveTenantId && !!effectiveUserId
  });
}
