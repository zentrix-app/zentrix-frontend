import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { networkKeys } from '@/lib/query-keys';
import {
  networkService,
  type LinkReferralPayload,
  type SetR1Payload,
  type SetR2Payload
} from './service';
import type { BranchOverview, NetworkOverview } from './types';

export { networkKeys };

export function useNetworkOverview(tenantId?: string, f0Id?: string) {
  return useQuery<NetworkOverview>({
    queryKey: networkKeys.overview(tenantId, f0Id),
    queryFn: ({ signal }) => networkService.getNetworkOverview(tenantId, f0Id, { signal })
  });
}

export function useBranchOverview(tenantId?: string, f1Id?: string) {
  return useQuery<BranchOverview>({
    queryKey: networkKeys.branch(tenantId, f1Id),
    queryFn: ({ signal }) => networkService.getBranchOverview(tenantId, f1Id, { signal })
  });
}

export function useSetR1() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SetR1Payload) => networkService.setR1(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: networkKeys.all });
    }
  });
}

export function useSetR2() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SetR2Payload) => networkService.setR2(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: networkKeys.all });
    }
  });
}

export function useLinkReferral() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: LinkReferralPayload) => networkService.linkReferral(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: networkKeys.all });
    }
  });
}
