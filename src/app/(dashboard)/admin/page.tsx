'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { WebhookMonitor } from '@/components/admin/webhook-monitor';
import { SyncBoard } from '@/components/admin/sync-board';
import { DLQManager } from '@/components/admin/dlq-manager';
import { useWebhookEvents } from '@/lib/hooks/use-webhook-events';
import { useSyncStatus } from '@/lib/hooks/use-sync-status';
import { useDLQEntries } from '@/lib/hooks/use-dlq-entries';
import { Skeleton } from '@/components/ui/skeleton';

export default function AdminPage() {
  const { data: webhooks, isLoading: webhooksLoading } = useWebhookEvents({});
  const { data: sync, isLoading: syncLoading } = useSyncStatus();
  const { data: dlq, isLoading: dlqLoading } = useDLQEntries({ resolved: false });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Webhook Events</CardTitle>
        </CardHeader>
        <CardContent>
          {webhooksLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <WebhookMonitor events={webhooks ?? []} />
          )}
        </CardContent>
      </Card>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Sync Status</CardTitle>
          </CardHeader>
          <CardContent>
            {syncLoading ? (
              <Skeleton className="h-48 w-full" />
            ) : (
              <SyncBoard operations={sync?.operations ?? []} summary={sync?.summary ?? { pending: 0, confirmed: 0, failed: 0 }} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Dead Letter Queue</CardTitle>
          </CardHeader>
          <CardContent>
            {dlqLoading ? (
              <Skeleton className="h-48 w-full" />
            ) : (
              <DLQManager entries={dlq ?? []} />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}