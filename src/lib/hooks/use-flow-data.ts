'use client';

import { useQuery } from '@tanstack/react-query';
import type { FlowData } from '@/lib/types/flow';

interface UseFlowDataOptions {
  fromMonth: number;
  toMonth: number;
  brokerId?: string;
}

export function useFlowData({ fromMonth, toMonth, brokerId }: UseFlowDataOptions) {
  return useQuery<FlowData>({
    queryKey: ['flow', fromMonth, toMonth, brokerId],
    queryFn: async () => {
      const params = new URLSearchParams({
        from: String(fromMonth),
        to: String(toMonth),
      });
      if (brokerId) params.set('broker_id', brokerId);

      const res = await fetch(`/api/dashboard/flow?${params}`);
      if (!res.ok) throw new Error(`Flow API failed: ${res.status}`);
      return res.json();
    },
    staleTime: 60_000,
  });
}