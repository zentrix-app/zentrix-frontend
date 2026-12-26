import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { kycKeys } from '@/lib/query-keys';
import { kycService } from './service';
import type { KycFormValues } from './types';

export function useKycState() {
  return useQuery({
    queryKey: kycKeys.state(),
    queryFn: ({ signal }) => kycService.getState({ signal })
  });
}

export function useSubmitKyc() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: KycFormValues) => kycService.submit(values),
    // After an error too: the profile may have been sent from another tab
    onSettled: () => queryClient.invalidateQueries({ queryKey: kycKeys.all })
  });
}
