'use client';

import { ScrollArea } from '@/components/ui/scroll-area';
import { WebhookRow } from './webhook-row';
import type { WebhookEvent } from '@/lib/types/admin';

interface WebhookMonitorProps {
  events: WebhookEvent[];
}

export function WebhookMonitor({ events }: WebhookMonitorProps) {
  return (
    <ScrollArea className="h-[400px]">
      <div className="space-y-2">
        {events.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">No webhook events</p>
        ) : (
          events.map((event) => <WebhookRow key={event.logId} event={event} />)
        )}
      </div>
    </ScrollArea>
  );
}