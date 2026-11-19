import { cn } from '@/lib/utils';
import { formatShare, formatShareDelta } from '../lib/format';

interface ShareRowProps {
  label: string;
  from: number;
  to: number;
}

// One "from → to (delta)" row of a deal preview
export function ShareRow({ label, from, to }: ShareRowProps) {
  const delta = Math.round((to - from) * 100) / 100;
  return (
    <div className='border-z-line-soft flex justify-between border-t px-3.5 py-2.5'>
      <span className='text-[12px]'>{label}</span>
      <span className='num text-[12px]'>
        <span className='text-z-muted'>{formatShare(from)}</span> → <b>{formatShare(to)}</b>{' '}
        <span
          className={cn(
            delta > 0 && 'text-z-up-text',
            delta < 0 && 'text-z-down-text',
            delta === 0 && 'text-z-muted'
          )}
        >
          {formatShareDelta(delta)}
        </span>
      </span>
    </div>
  );
}
