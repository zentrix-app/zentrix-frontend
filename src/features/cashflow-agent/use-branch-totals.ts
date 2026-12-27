import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { networkService } from '@/features/network/service';
import { mapFlow } from '@/features/network/split';
import { NetworkRole } from '@/features/network/types';
import { useAppUser } from '@/lib/auth';
import { networkKeys } from '@/lib/query-keys';
import { PersonaTier } from '@/lib/view-persona';

/** What a deal rate is applied to, by downline id. */
export type BranchTotals = ReadonlyMap<string, number>;

/**
 * All-time amount that R1 (F0: what the broker paid for a branch) or R2 (F1: what the branch
 * received for a trader) was taken from. Downlines without a split from the backend are left out.
 */
export function useBranchTotals(tier: PersonaTier): BranchTotals {
  const { user } = useAppUser();
  const tenantId = user?.tenantId;
  const tenantUserId = user?.tenantUserId;
  const isF0 = tier === PersonaTier.F0;

  const { data } = useQuery({
    queryKey: [...networkKeys.all, 'branch-totals', tenantId, tenantUserId],
    queryFn: ({ signal }) => networkService.getDownlineTree(tenantId!, tenantUserId!, { signal }),
    enabled: Boolean(tenantId && tenantUserId)
  });

  return React.useMemo(() => {
    const totals = new Map<string, number>();
    for (const node of data?.downlines ?? []) {
      const flow = mapFlow(node.flow, isF0 ? 'F0' : NetworkRole.F1);
      if (flow) totals.set(node.id, isF0 ? flow.total : flow.branch);
    }
    return totals;
  }, [data, isF0]);
}
