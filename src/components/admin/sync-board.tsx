'use client';

import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { SyncOperation, SyncSummary } from '@/lib/types/admin';

interface SyncBoardProps {
  operations: SyncOperation[];
  summary: SyncSummary;
}

const statusColors = {
  pending: 'bg-amber-500',
  confirmed: 'bg-emerald-500',
  failed: 'bg-red-500',
};

export function SyncBoard({ operations, summary }: SyncBoardProps) {
  const byStatus = {
    pending: operations.filter((o) => o.status === 'pending'),
    confirmed: operations.filter((o) => o.status === 'confirmed'),
    failed: operations.filter((o) => o.status === 'failed'),
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Badge className={statusColors.pending}>Pending: {summary.pending}</Badge>
        <Badge className={statusColors.confirmed}>Confirmed: {summary.confirmed}</Badge>
        <Badge className={statusColors.failed}>Failed: {summary.failed}</Badge>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {(['pending', 'confirmed', 'failed'] as const).map((status) => (
          <div key={status} className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground uppercase">{status}</p>
            {byStatus[status].map((op) => (
              <Card key={op.syncId} className="p-2">
                <div className="text-xs font-mono truncate">{op.ledgerId}</div>
                <div className="text-xs text-muted-foreground">{op.direction}</div>
                {op.errorMsg && <div className="text-xs text-red-500 truncate">{op.errorMsg}</div>}
              </Card>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}