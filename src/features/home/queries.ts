import { useQuery } from '@tanstack/react-query';
import { homeService } from './service';
import type { F1HomeOverview, F2HomeOverview, F2UnlinkedHomeOverview, HomeOverview } from './types';

export const homeKeys = {
  all: ['home'] as const,
  overview: (tier: string, tenantId?: string, userId?: string) =>
    [...homeKeys.all, 'overview', tier, tenantId ?? 'default', userId ?? 'me'] as const
};

// Queries wait until the viewer's tenant ids are known
function viewerQuery<T>(
  tier: string,
  tenantId: string | undefined,
  userId: string | undefined,
  fetcher: (tenantId: string, userId: string, signal: AbortSignal) => Promise<T>
) {
  return {
    queryKey: homeKeys.overview(tier, tenantId, userId),
    queryFn: ({ signal }: { signal: AbortSignal }) => fetcher(tenantId!, userId!, signal),
    enabled: Boolean(tenantId && userId)
  };
}

export function useHomeOverviewF0(tenantId?: string, userId?: string) {
  return useQuery<HomeOverview>(
    viewerQuery('f0', tenantId, userId, (t, u, signal) =>
      homeService.getOverviewF0(t, u, { signal })
    )
  );
}

export function useHomeOverviewF1(tenantId?: string, userId?: string) {
  return useQuery<F1HomeOverview>(
    viewerQuery('f1', tenantId, userId, (t, u, signal) =>
      homeService.getOverviewF1(t, u, { signal })
    )
  );
}

export function useHomeOverviewF2(tenantId?: string, userId?: string) {
  return useQuery<F2HomeOverview>(
    viewerQuery('f2', tenantId, userId, (t, u, signal) =>
      homeService.getOverviewF2(t, u, { signal })
    )
  );
}

export function useHomeOverviewF2Unlinked(tenantId?: string, userId?: string) {
  return useQuery<F2UnlinkedHomeOverview>(
    viewerQuery('f2-unlinked', tenantId, userId, (t, u, signal) =>
      homeService.getOverviewF2Unlinked(t, u, { signal })
    )
  );
}
