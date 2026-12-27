'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { MotionSwap } from '@/components/zentrix/motion';
import { ZPagination } from '@/components/zentrix/pagination';
import {
  ZCard,
  ZCardHeader,
  ZSegmented,
  ZTable,
  ZTh,
  type ZSpan
} from '@/components/zentrix/primitives';
import type { PaginationMeta } from '@/lib/services/service-types';

import { LEDGER_ID } from '../constants';
import { LEDGER_FILTER_OPTIONS, groupLedger } from '../ledger';
import { LedgerFilter, type IncomeKind, type LedgerEntry } from '../ledger-types';
import { LedgerGapRows } from './ledger-gap-rows';
import { LedgerRow } from './ledger-row';

const BALANCE_COLUMNS = ['held', 'available', 'processing'] as const;
const COLUMN_COUNT = 2 + BALANCE_COLUMNS.length;

interface BalanceLedgerProps {
  entries: LedgerEntry[];
  incomeKind: IncomeKind;
  filter: LedgerFilter;
  onFilterChange: (filter: LedgerFilter) => void;
  pagination?: PaginationMeta;
  onPageChange?: (page: number) => void;
  exportAction?: React.ReactNode;
  span?: ZSpan;
}

export function BalanceLedger({
  entries,
  incomeKind,
  filter,
  onFilterChange,
  pagination,
  onPageChange,
  exportAction,
  span = 12
}: BalanceLedgerProps) {
  const t = useTranslations('settingsCenter.ledger');
  const [expanded, setExpanded] = React.useState<ReadonlySet<string>>(() => new Set());

  const incomeLabel = t(`income.${incomeKind}`);
  const options = LEDGER_FILTER_OPTIONS.map((value) => ({
    value,
    label: value === LedgerFilter.INCOME ? incomeLabel : t(`filters.${value}`)
  }));

  function handleFilter(next: LedgerFilter): void {
    onFilterChange(next);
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
    <ZCard
      id={LEDGER_ID}
      span={span}
      aria-label={t('title')}
      className='scroll-mt-4 max-[900px]:scroll-mt-20'
    >
      <ZCardHeader
        title={t('title')}
        action={
          entries.length > 0 ? (
            <div className='flex max-w-full flex-wrap items-center gap-2.5'>
              <ZSegmented
                value={filter}
                onValueChange={handleFilter}
                options={options}
                ariaLabel={t('filterLabel')}
                className='max-w-full overflow-x-auto'
              />
              {exportAction}
            </div>
          ) : null
        }
      />
      {entries.length === 0 ? (
        <div className='text-z-muted flex flex-1 flex-col items-center justify-center gap-2 px-6 py-12 text-center text-[13px]'>
          <Icons.zLayers size={28} className='opacity-50' />
          <span className='text-z-fg font-semibold'>{t('empty.title')}</span>
          <span className='max-w-[360px] text-[12px]'>{t(`empty.${incomeKind}`)}</span>
        </div>
      ) : (
        <MotionSwap swapKey={`${filter}-${pagination?.page ?? 1}`} className='mt-3'>
          <ZTable>
            <thead>
              <tr>
                <ZTh className='max-[700px]:hidden'>{t('columns.time')}</ZTh>
                <ZTh className='max-[700px]:pl-4'>{t('columns.type')}</ZTh>
                {BALANCE_COLUMNS.map((column) => (
                  <ZTh key={column} align='right'>
                    {t(`columns.${column}`)}
                  </ZTh>
                ))}
              </tr>
            </thead>
            <tbody>
              {groupLedger(entries, filter).map((item) =>
                item.kind === 'row' ? (
                  <LedgerRow key={item.entry.id} entry={item.entry} incomeLabel={incomeLabel} />
                ) : (
                  <LedgerGapRows
                    key={item.id}
                    item={item}
                    open={expanded.has(item.id)}
                    columnCount={COLUMN_COUNT}
                    incomeLabel={incomeLabel}
                    onToggle={toggleGap}
                  />
                )
              )}
            </tbody>
          </ZTable>
        </MotionSwap>
      )}
      <ZPagination
        pagination={pagination}
        onPageChange={onPageChange}
        className='px-6 max-[700px]:px-4'
      />
    </ZCard>
  );
}
