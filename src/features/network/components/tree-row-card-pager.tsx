import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import type { TreeRow } from '../tree';
import { cardBase } from './tree-widgets';

type MoreRow = Extract<TreeRow, { type: 'more' }>;
type RemindRow = Extract<TreeRow, { type: 'remind' }>;

export function MoreCard({ row }: { row: MoreRow }) {
  const t = useTranslations('network.tree');
  return (
    <div
      className={cn(
        cardBase,
        'border-z-line2 text-z-primary-text hover:bg-z-hover min-h-9 border-dashed pr-3 text-[12px] font-semibold'
      )}
    >
      <Icons.chevronDown size={16} className='shrink-0' />
      <span className='min-w-0 flex-1 truncate'>{t('more', { count: row.next })}</span>
      <span className='num text-z-muted text-[11px] font-medium'>
        {t('moreMeta', { shown: row.shown, total: row.total })}
      </span>
    </div>
  );
}

export function RemindCard({ row }: { row: RemindRow }) {
  const t = useTranslations('network.tree');
  return (
    <div
      className={cn(
        cardBase,
        'border-z-warn/60 text-z-warn-text hover:bg-z-warn-soft min-h-9 border-dashed pr-3 text-[12px] font-semibold'
      )}
    >
      <Icons.zSend size={15} className='shrink-0' />
      <span className='min-w-0 flex-1 truncate'>{t('remind', { count: row.count })}</span>
    </div>
  );
}
