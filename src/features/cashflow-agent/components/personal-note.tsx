import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Icons, type Icon } from '@/components/icons';
import { tradesHref } from '@/features/trades/links';
import { TOUCH_TARGET } from '@/lib/touch-target';
import { cn } from '@/lib/utils';
import { PersonalNoteKind } from '../enums';

const NOTE_ICONS: Record<PersonalNoteKind, { icon: Icon; className: string }> = {
  [PersonalNoteKind.NO_TRADES]: { icon: Icons.info, className: 'text-z-info' },
  [PersonalNoteKind.IDLE]: { icon: Icons.info, className: 'text-z-info' },
  [PersonalNoteKind.UP]: { icon: Icons.trendingUp, className: 'text-z-up' },
  [PersonalNoteKind.DOWN]: { icon: Icons.trendingDown, className: 'text-z-warn-text' }
};

interface PersonalNoteProps {
  kind: PersonalNoteKind;
  latestDay: string;
  changePercent: number;
}

export function PersonalNote({ kind, latestDay, changePercent }: PersonalNoteProps) {
  const t = useTranslations('cashflowAgent.personal');
  const { icon: NoteIcon, className } = NOTE_ICONS[kind];

  return (
    <div className='border-z-line-soft bg-z-sunken flex items-start gap-3 rounded-2xl border px-4 py-3'>
      <NoteIcon size={16} className={cn('mt-0.5 shrink-0', className)} />
      <div className='min-w-0 flex-1'>
        <h3 className='text-z-fg m-0 text-[13.5px] font-semibold'>
          {t(`note.${kind}.title`, { day: latestDay, percent: changePercent })}
        </h3>
        <p className='text-z-muted m-0 mt-0.5 text-[12.5px] text-pretty'>
          {t(`note.${kind}.desc`)}
        </p>
        {kind !== PersonalNoteKind.NO_TRADES && (
          <Link
            href={tradesHref()}
            className={cn(
              TOUCH_TARGET,
              'text-z-primary-text mt-1.5 inline-flex items-center gap-1 text-[12.5px] font-semibold'
            )}
          >
            {t('viewTrades')}
            <Icons.zChevronRight size={13} />
          </Link>
        )}
      </div>
    </div>
  );
}
