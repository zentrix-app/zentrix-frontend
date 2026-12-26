import { useTranslations } from 'next-intl';
import { ZDot, ZPill, zText } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import type { R1HistoryEntry } from '../types';
import { formatPercent } from '@/lib/format-number';
import { formatDay } from '../format';

interface R1HistoryProps {
  entries: R1HistoryEntry[];
  title?: string;
  hideTitle?: boolean;
}

function sameYear(a: string, b: string): boolean {
  return a.slice(0, 4) === b.slice(0, 4);
}

export function R1History({ entries, title, hideTitle = false }: R1HistoryProps) {
  const t = useTranslations('network.history');

  return (
    <div>
      {!hideTitle && <div className={zText.label}>{title ?? t('title')}</div>}
      {entries.length === 0 && <div className='text-z-muted text-[11px]'>{t('empty')}</div>}
      {entries.map((entry) => {
        const active = entry.to === null;
        return (
          <div key={`${entry.from}-${entry.rate}`} className='flex items-center gap-3 py-1.5'>
            <ZDot className={cn('size-2', active ? 'text-z-primary' : 'text-z-line2')} />
            <span
              className={cn('num min-w-12', active ? 'font-bold' : 'text-z-text2 font-semibold')}
            >
              {formatPercent(entry.rate)}
            </span>
            <span className='text-z-muted flex-1 text-[11px]'>
              {entry.to === null
                ? t('since', { date: formatDay(entry.from) })
                : t('range', {
                    from: formatDay(entry.from, !sameYear(entry.from, entry.to)),
                    to: formatDay(entry.to)
                  })}
            </span>
            {active && (
              <ZPill tone='pri' className='h-5 text-[11px]'>
                {t('active')}
              </ZPill>
            )}
          </div>
        );
      })}
    </div>
  );
}
