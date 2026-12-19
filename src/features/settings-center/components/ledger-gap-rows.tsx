import * as React from 'react';
import { useTranslations } from 'next-intl';
import { ZTd } from '@/components/zentrix/primitives';
import { formatSigned } from '@/lib/format-number';
import type { LedgerGapItem } from '../ledger';
import { LedgerRow } from './ledger-row';

const LEDGER_COLUMN_COUNT = 5;

interface LedgerGapRowsProps {
  item: LedgerGapItem;
  open: boolean;
  hiddenLabel: string;
  incomeLabel: string;
  onToggle: (id: string) => void;
}

export function LedgerGapRows({
  item,
  open,
  hiddenLabel,
  incomeLabel,
  onToggle
}: LedgerGapRowsProps) {
  const t = useTranslations('settingsCenter.ledger');
  return (
    <React.Fragment>
      <tr>
        <ZTd colSpan={LEDGER_COLUMN_COUNT} className='py-2'>
          <button
            type='button'
            aria-expanded={open}
            aria-label={t(open ? 'gap.hideAria' : 'gap.showAria', {
              count: item.entries.length,
              label: hiddenLabel
            })}
            onClick={() => onToggle(item.id)}
            className='group text-z-muted hover:text-z-fg focus-visible:outline-z-primary flex w-full cursor-pointer items-center gap-3 rounded-lg text-[12px] focus-visible:outline-2'
          >
            <span aria-hidden='true' className='border-z-line2 flex-1 border-t border-dashed' />
            <span className='num'>
              {t('gap.label', { label: hiddenLabel, amount: formatSigned(item.total) })}
            </span>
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
