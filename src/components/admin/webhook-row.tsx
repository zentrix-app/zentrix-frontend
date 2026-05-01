import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { WebhookEvent } from '@/lib/types/admin';

interface WebhookRowProps {
  event: WebhookEvent;
}

const statusColors: Record<number, string> = {
  200: 'bg-emerald-500',
  202: 'bg-emerald-500',
  400: 'bg-amber-500',
  500: 'bg-red-500',
};

const hmacVariant: Record<string, 'default' | 'destructive' | 'outline'> = {
  valid: 'default',
  invalid: 'destructive',
  missing: 'outline',
};

export function WebhookRow({ event }: WebhookRowProps) {
  return (
    <div className="flex items-center gap-3 p-3 border rounded-lg text-sm">
      <div className="w-2 h-2 rounded-full bg-muted-foreground" />
      <span className="text-xs text-muted-foreground w-36">
        {new Date(event.receivedAt).toLocaleTimeString()}
      </span>
      <span className="font-medium w-28">{event.brokerName}</span>
      <span className="text-xs font-mono text-muted-foreground w-24 truncate">{event.txId}</span>
      <Badge className={cn('w-12 text-center justify-center', statusColors[event.httpStatus] ?? 'bg-muted')}>
        {event.httpStatus}
      </Badge>
      <Badge variant={hmacVariant[event.hmacValid]}>{event.hmacValid}</Badge>
      {event.errorMsg && (
        <span className="text-xs text-red-500 truncate">{event.errorMsg}</span>
      )}
    </div>
  );
}