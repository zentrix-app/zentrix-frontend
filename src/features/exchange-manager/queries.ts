import { useQuery } from '@tanstack/react-query';
import { exchangeKeys } from '@/lib/query-keys';
import { useAppUser } from '@/lib/auth';
import {
  DEFAULT_QUERY_PERIOD,
  DEFAULT_TRANSACTIONS_PAGE,
  EXCHANGE_TRANSACTIONS_PAGE_SIZE
} from './constants';
import { brokerService, type TenantScope } from './service';
import type {
  BrokersResponse,
  MetricsResponse,
  Period,
  TreeResponse,
  TransactionsResponse
} from './types';

export { exchangeKeys };

/** Explicit ids win over the signed-in user's; null until both are known (no seed fallback). */
function useTenantScope(tenantId?: string, tenantUserId?: string): TenantScope | null {
  const { user } = useAppUser();
  const effectiveTenantId = tenantId || user?.tenantId;
  const effectiveUserId = tenantUserId || user?.tenantUserId;
  if (!effectiveTenantId || !effectiveUserId) return null;
  return { tenantId: effectiveTenantId, tenantUserId: effectiveUserId };
}

function scopeKey(scope: TenantScope | null): string[] {
  return scope ? [scope.tenantId, scope.tenantUserId] : [];
}

export function useBrokers() {
  return useQuery<BrokersResponse>({
    queryKey: exchangeKeys.list(),
    queryFn: ({ signal }) => brokerService.getBrokers({ signal })
  });
}

export function useBrokerMetrics(
  brokerSlug: string | null,
  nodeId?: string,
  period: Period = DEFAULT_QUERY_PERIOD,
  enabled: boolean = true,
  tenantId?: string,
  tenantUserId?: string
) {
  const scope = useTenantScope(tenantId, tenantUserId);

  return useQuery<MetricsResponse>({
    queryKey: [...exchangeKeys.metrics(brokerSlug, nodeId, period), ...scopeKey(scope)],
    queryFn: ({ signal }) =>
      brokerService.getMetrics(brokerSlug, nodeId, period, { signal }, scope!),
    enabled: !!brokerSlug && enabled && !!scope
  });
}

export function useBrokerTree(
  brokerSlug: string | null,
  enabled: boolean = true,
  tenantId?: string,
  tenantUserId?: string
) {
  const scope = useTenantScope(tenantId, tenantUserId);

  return useQuery<TreeResponse>({
    queryKey: [...exchangeKeys.tree(brokerSlug), ...scopeKey(scope)],
    queryFn: ({ signal }) => brokerService.getTree(brokerSlug, undefined, { signal }, scope!),
    enabled: !!brokerSlug && enabled && !!scope
  });
}

export function useBrokerTransactions(
  brokerSlug: string | null,
  nodeId?: string,
  period: Period = DEFAULT_QUERY_PERIOD,
  search: string = '',
  page: number = DEFAULT_TRANSACTIONS_PAGE,
  enabled: boolean = true,
  tenantId?: string,
  tenantUserId?: string
) {
  const scope = useTenantScope(tenantId, tenantUserId);

  return useQuery<TransactionsResponse>({
    queryKey: [
      ...exchangeKeys.transactions(brokerSlug, nodeId, period, search, page),
      ...scopeKey(scope)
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
        scope!
      ),
    enabled: !!brokerSlug && enabled && !!scope
  });
}
