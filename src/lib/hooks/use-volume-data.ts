'use client';

import { useQuery } from '@tanstack/react-query';
import type { VolumeData, GroupBy } from '@/lib/types/volume';

interface UseVolumeDataOptions {
  fromMonth: number;
  toMonth: number;
  brokerId?: string;
  groupBy?: GroupBy;
}

export function useVolumeData({ fromMonth, toMonth, brokerId, groupBy = 'month' }: UseVolumeDataOptions) {
  return useQuery<VolumeData>({
    queryKey: ['volume', fromMonth, toMonth, brokerId, groupBy],
    queryFn: async () => {
      const params = new URLSearchParams({
        from: String(fromMonth),
        to: String(toMonth),
        group_by: groupBy,
      });
      if (brokerId) params.set('broker_id', brokerId);

      const res = await fetch(`/api/dashboard/volume?${params}`);
      if (!res.ok) throw new Error(`Volume API failed: ${res.status}`);
      return res.json();
    },
    staleTime: 60_000,
  });
}