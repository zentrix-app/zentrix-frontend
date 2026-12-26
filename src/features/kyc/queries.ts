import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { kycKeys } from '@/lib/query-keys';
import { kycService } from './service';
import { KycStatus, type KycFormValues, type KycState } from './types';

export function useKycState() {
  return useQuery({
    queryKey: kycKeys.state(),
    queryFn: ({ signal }) => kycService.getState({ signal })
  });
}

/** False while no check is needed and none was sent, so there is nothing to do or read. */
export function kycApplies(state: Pick<KycState, 'required' | 'status'> | undefined): boolean {
  return state !== undefined && (state.required || state.status !== KycStatus.NONE);
}

export function useSubmitKyc() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: KycFormValues) => kycService.submit(values),
    // After an error too: the profile may have been sent from another tab
    onSettled: () => queryClient.invalidateQueries({ queryKey: kycKeys.all })
  });
}
