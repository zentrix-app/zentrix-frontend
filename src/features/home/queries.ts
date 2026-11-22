import { useQuery } from '@tanstack/react-query';
import { homeService } from './service';
import type { F1HomeOverview, F2HomeOverview, F2UnlinkedHomeOverview, HomeOverview } from './types';

export const homeKeys = {
  all: ['home'] as const,
  overview: (tier: string, tenantId?: string, userId?: string) =>
    [...homeKeys.all, 'overview', tier, tenantId ?? 'default', userId ?? 'me'] as const
};

export function useHomeOverviewF0(tenantId?: string, userId?: string) {
  return useQuery<HomeOverview>({
    queryKey: homeKeys.overview('f0', tenantId, userId),
    queryFn: ({ signal }) => homeService.getOverviewF0(tenantId, userId, { signal })
  });
}

export function useHomeOverviewF1(tenantId?: string, userId?: string) {
  return useQuery<F1HomeOverview>({
    queryKey: homeKeys.overview('f1', tenantId, userId),
    queryFn: ({ signal }) => homeService.getOverviewF1(tenantId, userId, { signal })
  });
}

export function useHomeOverviewF2(tenantId?: string, userId?: string) {
  return useQuery<F2HomeOverview>({
    queryKey: homeKeys.overview('f2', tenantId, userId),
    queryFn: ({ signal }) => homeService.getOverviewF2(tenantId, userId, { signal })
  });
}

export function useHomeOverviewF2Unlinked(tenantId?: string, userId?: string) {
  return useQuery<F2UnlinkedHomeOverview>({
    queryKey: homeKeys.overview('f2-unlinked', tenantId, userId),
    queryFn: ({ signal }) => homeService.getOverviewF2Unlinked(tenantId, userId, { signal })
  });
}
