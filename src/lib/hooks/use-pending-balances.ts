'use client';

import { useQuery } from '@tanstack/react-query';
import type { PendingBalance } from '@/lib/types/balance';

interface UsePendingBalancesOptions {
  brokerId?: string;
  tier?: string;
}

export function usePendingBalances({ brokerId, tier }: UsePendingBalancesOptions) {
  return useQuery<PendingBalance[]>({
    queryKey: ['balances', brokerId, tier],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (brokerId) params.set('broker_id', brokerId);
      if (tier) params.set('tier', tier);

      const res = await fetch(`/api/balances/pending?${params}`);
      if (!res.ok) throw new Error(`Balances API failed: ${res.status}`);
      return res.json();
    },
    staleTime: 30_000,
  });
}