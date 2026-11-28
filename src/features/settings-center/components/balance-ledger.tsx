'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { MotionSwap } from '@/components/zentrix/motion';

import { Icons } from '@/components/icons';
import {
  ZCard,
  ZCardHeader,
  ZSegmented,
  ZTable,
  ZTh,
  type ZSpan
} from '@/components/zentrix/primitives';

import { LEDGER_FILTER_OPTIONS, groupLedger } from '../ledger';
import { LedgerFilter, type IncomeKind, type LedgerEntry } from '../types';
import { LedgerGapRows } from './ledger-gap-rows';
import { LedgerRow } from './ledger-row';

interface BalanceLedgerProps {
  entries: LedgerEntry[];
  incomeKind: IncomeKind;
  span?: ZSpan;
}

export function BalanceLedger({ entries, incomeKind, span = 8 }: BalanceLedgerProps) {
  const t = useTranslations('settingsCenter.ledger');
  const [filter, setFilter] = React.useState<LedgerFilter>(LedgerFilter.ALL);
  const [expanded, setExpanded] = React.useState<Set<string>>(() => new Set());

  const items = groupLedger(entries, filter);
  const incomeLabel = t(`income.${incomeKind}`);
  const hiddenLabel = filter === LedgerFilter.PAYOUT ? incomeLabel : t('filters.payout');
  const options = LEDGER_FILTER_OPTIONS.map((value) => ({
    value,
    label: value === LedgerFilter.INCOME ? incomeLabel : t(`filters.${value}`)
  }));

  function handleFilter(next: LedgerFilter): void {
    setFilter(next);
    setExpanded(new Set());
  }

  function toggleGap(id: string): void {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <ZCard span={span} aria-label={t('title')}>
      <ZCardHeader
        title={t('title')}
        action={
          entries.length > 0 ? (
            <ZSegmented
              value={filter}
              onValueChange={handleFilter}
              options={options}
              ariaLabel={t('filterLabel')}
              className='max-w-full overflow-x-auto'
            />
          ) : null
        }
      />
      {entries.length === 0 ? (
        <div className='text-z-muted flex flex-1 flex-col items-center justify-center gap-2 px-6 py-16 text-center text-[13px]'>
          <Icons.zLayers size={28} className='opacity-50' />
          <span className='text-z-fg font-semibold'>{t('empty.title')}</span>
          <span className='max-w-[360px] text-[12px]'>{t(`empty.${incomeKind}`)}</span>
        </div>
      ) : (
        <MotionSwap swapKey={filter} className='mt-3'>
          <ZTable>
            <thead>
              <tr>
                <ZTh>{t('columns.time')}</ZTh>
                <ZTh>{t('columns.type')}</ZTh>
                <ZTh align='right'>{t('columns.change')}</ZTh>
                <ZTh align='right'>{t('columns.availableAfter')}</ZTh>
                <ZTh align='right'>{t('columns.processingAfter')}</ZTh>
              </tr>
            </thead>
            <tbody>
              {items.map((item) =>
                item.kind === 'row' ? (
                  <LedgerRow key={item.entry.id} entry={item.entry} incomeLabel={incomeLabel} />
                ) : (
                  <LedgerGapRows
                    key={item.id}
                    item={item}
                    open={expanded.has(item.id)}
                    hiddenLabel={hiddenLabel}
                    incomeLabel={incomeLabel}
                    onToggle={toggleGap}
                  />
                )
              )}
            </tbody>
          </ZTable>
        </MotionSwap>
      )}
    </ZCard>
  );
}
