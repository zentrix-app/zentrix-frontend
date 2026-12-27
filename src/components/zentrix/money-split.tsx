import { formatAmount } from '@/lib/format-number';
import { cn } from '@/lib/utils';

export interface MoneySplitPart {
  key: string;
  label: string;
  amount: number;
  tone: 'you' | 'agent' | 'trader' | 'master';
}

export interface MoneySplitProps {
  totalLabel?: string;
  total?: number;
  parts: MoneySplitPart[];
}

const CURRENCY = 'USD';

const FILL: Record<MoneySplitPart['tone'], string> = {
  you: 'bg-z-primary',
  agent: 'bg-z-info',
  trader: 'bg-z-warn',
  master: 'bg-z-muted'
};

/** Who gets how much of one amount: a proportional bar and one line per part, the viewer first. */
export function MoneySplit({ totalLabel, total, parts }: MoneySplitProps) {
  const ordered = [
    ...parts.filter((part) => part.tone === 'you'),
    ...parts.filter((part) => part.tone !== 'you')
  ];
  const visible = ordered.filter((part) => part.amount > 0);

  return (
    <div className='flex min-w-0 flex-col gap-3 text-[13px]'>
      {total !== undefined && (
        <div className='flex items-baseline justify-between gap-3'>
          <span className='text-z-muted min-w-0'>{totalLabel}</span>
          <span className='num text-z-text2 shrink-0 font-semibold'>
            {formatAmount(total)} {CURRENCY}
          </span>
        </div>
      )}
      <div
        aria-hidden='true'
        className='bg-z-surface2 flex h-2 gap-0.5 overflow-hidden rounded-full'
      >
        {visible.map((part) => (
          <span
            key={part.key}
            className={cn('min-w-0.5 basis-0', FILL[part.tone])}
            style={{ flexGrow: part.amount }}
          />
        ))}
      </div>
      <ul className='m-0 flex list-none flex-col gap-2 p-0'>
        {ordered.map((part) => (
          <li key={part.key} className='flex items-baseline justify-between gap-3'>
            <span className='flex min-w-0 items-baseline gap-2'>
              <span
                aria-hidden='true'
                className={cn('size-2 shrink-0 rounded-full', FILL[part.tone])}
              />
              <span className={cn('min-w-0 break-words', part.tone === 'you' && 'font-semibold')}>
                {part.label}
              </span>
            </span>
            <span
              className={cn(
                'num shrink-0',
                part.tone === 'you' ? 'text-z-primary-text font-bold' : 'text-z-text2 font-medium'
              )}
            >
              {formatAmount(part.amount)} {CURRENCY}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
