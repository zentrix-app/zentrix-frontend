import { useQuery } from '@tanstack/react-query';
import { exchangeKeys } from '@/lib/query-keys';
import { useAppUser } from '@/lib/auth';
import {
  DEFAULT_QUERY_PERIOD,
  DEFAULT_TRANSACTIONS_LIMIT,
  DEFAULT_TRANSACTIONS_PAGE
} from './constants';
import { brokerService } from './service';
import type {
  BrokersResponse,
  MetricsResponse,
  Period,
  TreeResponse,
  TransactionsResponse
} from './types';

export { exchangeKeys };

const DEFAULT_TENANT_KEY = 'default';
const DEFAULT_USER_KEY = 'me';

/** Explicit ids win over the signed-in user's tenant scope. */
function useTenantScope(tenantId?: string, tenantUserId?: string) {
  const { user } = useAppUser();
  const effectiveTenantId = tenantId || user?.tenantId;
  const effectiveUserId = tenantUserId || user?.tenantUserId;
  return {
    tenantId: effectiveTenantId,
    tenantUserId: effectiveUserId,
    keySuffix: [effectiveTenantId ?? DEFAULT_TENANT_KEY, effectiveUserId ?? DEFAULT_USER_KEY]
  };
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
    queryKey: [...exchangeKeys.metrics(brokerSlug, nodeId, period), ...scope.keySuffix],
    queryFn: ({ signal }) =>
      brokerService.getMetrics(
        brokerSlug,
        nodeId,
        period,
        { signal },
        scope.tenantId,
        scope.tenantUserId
      ),
    enabled: !!brokerSlug && enabled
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
    queryKey: [...exchangeKeys.tree(brokerSlug), ...scope.keySuffix],
    queryFn: ({ signal }) =>
      brokerService.getTree(brokerSlug, undefined, { signal }, scope.tenantId, scope.tenantUserId),
    enabled: !!brokerSlug && enabled
  });
}

export function useBrokerTransactions(
  brokerSlug: string | null,
  nodeId?: string,
  period: Period = DEFAULT_QUERY_PERIOD,
  search: string = '',
  enabled: boolean = true,
  tenantId?: string,
  tenantUserId?: string
) {
  const scope = useTenantScope(tenantId, tenantUserId);

  return useQuery<TransactionsResponse>({
    queryKey: [
      ...exchangeKeys.transactions(brokerSlug, nodeId, period, search),
      ...scope.keySuffix
    ],
    queryFn: ({ signal }) =>
      brokerService.getTransactions(
        brokerSlug,
        nodeId,
        period,
        search,
        DEFAULT_TRANSACTIONS_PAGE,
        DEFAULT_TRANSACTIONS_LIMIT,
        { signal },
        scope.tenantId,
        scope.tenantUserId
      ),
    enabled: !!brokerSlug && enabled
  });
}
