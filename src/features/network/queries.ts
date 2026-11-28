import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { networkKeys } from '@/lib/query-keys';
import { networkService } from './service';
import type {
  BranchOverview,
  LinkReferralPayload,
  NetworkOverview,
  SetR1Payload,
  SetR2Payload
} from './types';

export { networkKeys };

// Enabled only once the signed-in user's ids are known; no seed fallback
export function useNetworkOverview(tenantId?: string, f0Id?: string) {
  return useQuery<NetworkOverview>({
    queryKey: networkKeys.overview(tenantId, f0Id),
    queryFn: ({ signal }) => networkService.getNetworkOverview(tenantId!, f0Id!, { signal }),
    enabled: !!tenantId && !!f0Id
  });
}

export function useBranchOverview(tenantId?: string, f1Id?: string) {
  return useQuery<BranchOverview>({
    queryKey: networkKeys.branch(tenantId, f1Id),
    queryFn: ({ signal }) => networkService.getBranchOverview(tenantId!, f1Id!, { signal }),
    enabled: !!tenantId && !!f1Id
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
