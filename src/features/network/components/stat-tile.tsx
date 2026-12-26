import { cn } from '@/lib/utils';
import { formatMetric } from '../format';

interface StatTileProps {
  label: string;
  value: number | null;
  highlight?: boolean;
}

export function StatTile({ label, value, highlight }: StatTileProps) {
  return (
    <div className={cn('rounded-[14px] p-3', highlight ? 'bg-z-primary-soft' : 'bg-z-sunken')}>
      <div className={cn('text-[11px]', highlight ? 'text-z-primary-text' : 'text-z-muted')}>
        {label}
      </div>
      <div className={cn('num text-[17px] font-bold', highlight && 'text-z-primary-text')}>
        {formatMetric(value)}
      </div>
    </div>
  );
}
