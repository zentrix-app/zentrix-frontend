import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZDot, ZPill } from '@/components/zentrix/primitives';
import { TOUCH_TARGET } from '@/lib/touch-target';
import { cn } from '@/lib/utils';
import type { R1HistoryEntry, RateBase } from '../types';
import { formatDay } from '../format';
import { RateText } from './rate-text';

interface R1HistoryProps {
  entries: R1HistoryEntry[];
  base: RateBase;
}

function sameYear(a: string, b: string): boolean {
  return a.slice(0, 4) === b.slice(0, 4);
}

/** Earlier rates, folded. A single entry is the current rate, which the form already shows. */
export function R1History({ entries, base }: R1HistoryProps) {
  const t = useTranslations('network.history');
  if (entries.length < 2) return null;

  return (
    <details className='group'>
      <summary
        className={cn(
          TOUCH_TARGET,
          'text-z-muted hover:text-z-fg focus-visible:outline-z-primary flex w-fit cursor-pointer list-none items-center gap-1 rounded-lg text-[13px] font-medium focus-visible:outline-2 [&::-webkit-details-marker]:hidden'
        )}
      >
        <Icons.chevronRight
          size={14}
          className='transition-transform duration-200 group-open:rotate-90 motion-reduce:transition-none'
        />
        {t('title')}
      </summary>
      <div className='pt-2'>
        {entries.map((entry) => {
          const active = entry.to === null;
          return (
            <div key={`${entry.from}-${entry.rate}`} className='flex items-center gap-3 py-1.5'>
              <ZDot className={cn('size-2', active ? 'text-z-primary' : 'text-z-line2')} />
              <span className='min-w-0 flex-1'>
                <span
                  className={cn('num block', active ? 'font-bold' : 'text-z-text2 font-semibold')}
                >
                  <RateText rate={entry.rate} base={base} />
                </span>
                <span className='text-z-muted block text-[11px]'>
                  {entry.to === null
                    ? t('since', { date: formatDay(entry.from) })
                    : t('range', {
                        from: formatDay(entry.from, !sameYear(entry.from, entry.to)),
                        to: formatDay(entry.to)
                      })}
                </span>
              </span>
              {active && (
                <ZPill tone='pri' className='h-5 shrink-0 text-[11px]'>
                  {t('active')}
                </ZPill>
              )}
            </div>
          );
        })}
      </div>
    </details>
  );
}
