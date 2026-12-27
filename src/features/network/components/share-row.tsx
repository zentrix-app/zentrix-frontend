import { cn } from '@/lib/utils';
import { formatShare, formatShareDelta } from '../format';

interface ShareRowProps {
  label: string;
  from: number;
  to: number;
  // The viewer's own part
  isYou?: boolean;
}

// One row of a deal preview: "from → to (delta)", or just the amount while nothing changes
export function ShareRow({ label, from, to, isYou = false }: ShareRowProps) {
  const delta = Math.round((to - from) * 100) / 100;
  return (
    <div className='border-z-line-soft flex justify-between gap-3 border-t px-3.5 py-2.5'>
      <span className={cn('min-w-0 text-[12px]', isYou && 'text-z-primary-text font-semibold')}>
        {label}
      </span>
      <span className='num shrink-0 text-[12px]'>
        {delta !== 0 && <span className='text-z-muted'>{formatShare(from)} → </span>}
        <b>{formatShare(to)}</b>
        {delta !== 0 && (
          <span className={cn(delta > 0 ? 'text-z-up-text' : 'text-z-down-text')}>
            {` (${formatShareDelta(delta)})`}
          </span>
        )}
      </span>
    </div>
  );
}
