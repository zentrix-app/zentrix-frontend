import * as React from 'react';
import { useTranslations } from 'next-intl';
import { ZTd } from '@/components/zentrix/primitives';
import type { LedgerGapItem } from '../ledger';
import { LedgerRow } from './ledger-row';

interface LedgerGapRowsProps {
  item: LedgerGapItem;
  open: boolean;
  columnCount: number;
  incomeLabel: string;
  onToggle: (id: string) => void;
}

export function LedgerGapRows({
  item,
  open,
  columnCount,
  incomeLabel,
  onToggle
}: LedgerGapRowsProps) {
  const t = useTranslations('settingsCenter.ledger');
  return (
    <React.Fragment>
      <tr>
        <ZTd colSpan={columnCount} className='py-2'>
          <button
            type='button'
            aria-expanded={open}
            onClick={() => onToggle(item.id)}
            className='group text-z-muted hover:text-z-fg focus-visible:outline-z-primary sticky left-6 flex w-full cursor-pointer max-[700px]:w-[calc(100vw-5rem)] items-center gap-3 rounded-lg text-[12px] focus-visible:outline-2'
          >
            <span aria-hidden='true' className='border-z-line2 flex-1 border-t border-dashed' />
            <span className='num'>{t('gap.label', { count: item.entries.length })}</span>
            <span className='text-z-primary-text group-hover:text-z-fg font-semibold'>
              {open ? t('gap.hide') : t('gap.show')}
            </span>
            <span aria-hidden='true' className='border-z-line2 flex-1 border-t border-dashed' />
          </button>
        </ZTd>
      </tr>
      {open &&
        item.entries.map((entry) => (
          <LedgerRow key={entry.id} entry={entry} incomeLabel={incomeLabel} nested />
        ))}
    </React.Fragment>
  );
}
