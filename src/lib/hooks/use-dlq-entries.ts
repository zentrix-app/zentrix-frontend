'use client';

import { useQuery } from '@tanstack/react-query';
import type { DLQEntry } from '@/lib/types/admin';

interface UseDLQEntriesOptions {
  resolved?: boolean;
}

export function useDLQEntries({ resolved = false }: UseDLQEntriesOptions) {
  return useQuery<DLQEntry[]>({
    queryKey: ['dlq', resolved],
    queryFn: async () => {
      const params = new URLSearchParams({ resolved: String(resolved) });
      const res = await fetch(`/api/admin/dlq?${params}`);
      if (!res.ok) throw new Error(`DLQ API failed: ${res.status}`);
      return res.json();
    },
    staleTime: 30_000,
  });
}