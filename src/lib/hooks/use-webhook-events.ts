'use client';

import { useQuery } from '@tanstack/react-query';
import type { WebhookEvent } from '@/lib/types/admin';

interface UseWebhookEventsOptions {
  brokerId?: string;
}

export function useWebhookEvents({ brokerId }: UseWebhookEventsOptions) {
  return useQuery<WebhookEvent[]>({
    queryKey: ['webhooks', brokerId],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (brokerId) params.set('broker_id', brokerId);

      const res = await fetch(`/api/admin/webhooks?${params}`);
      if (!res.ok) throw new Error(`Webhooks API failed: ${res.status}`);
      return res.json();
    },
    refetchInterval: 5_000,
    staleTime: 1_000,
  });
}