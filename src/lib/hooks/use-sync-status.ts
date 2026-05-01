'use client';

import { useQuery } from '@tanstack/react-query';
import type { SyncOperation, SyncSummary } from '@/lib/types/admin';

export function useSyncStatus() {
  return useQuery<{ operations: SyncOperation[]; summary: SyncSummary }>({
    queryKey: ['sync'],
    queryFn: async () => {
      const res = await fetch('/api/admin/sync');
      if (!res.ok) throw new Error(`Sync API failed: ${res.status}`);
      return res.json();
    },
    refetchInterval: 10_000,
    staleTime: 2_000,
  });
}