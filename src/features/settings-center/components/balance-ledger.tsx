'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { MotionSwap } from '@/components/zentrix/motion';

import { Icons } from '@/components/icons';
import { ZCard, ZCardHeader, ZSegmented, ZTable, ZTd, ZTh } from '@/components/zentrix/primitives';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';

import type {
  IncomeKind,
  LedgerCategory,
  LedgerEntry,
  LedgerEntryType,
  LedgerFilter
} from '../api/types';

interface BalanceLedgerProps {
  entries: LedgerEntry[];
  incomeKind: IncomeKind;
}

type LedgerItem =
  | { kind: 'row'; entry: LedgerEntry }
  | { kind: 'gap'; id: string; entries: LedgerEntry[]; total: number };

function categoryOf(type: LedgerEntryType): LedgerCategory {
  return type === 'income' ? 'income' : 'payout';
}

// Consecutive hidden rows collapse into one gap so running balances still add up
function groupLedger(entries: LedgerEntry[], filter: LedgerFilter): LedgerItem[] {
  const items: LedgerItem[] = [];
  for (const entry of entries) {
    if (filter === 'all' || categoryOf(entry.type) === filter) {
      items.push({ kind: 'row', entry });
      continue;
    }
    const last = items[items.length - 1];
    if (last?.kind === 'gap') {
      last.entries.push(entry);
      last.total = Math.round((last.total + entry.availableChange) * 100) / 100;
    } else {
      items.push({ kind: 'gap', id: entry.id, entries: [entry], total: entry.availableChange });
    }
  }
  return items;
}

function changeClass(value: number): string {
  if (value > 0) return 'text-z-up-text';
  if (value < 0) return 'text-z-down-text';
  return 'text-z-muted';
}

export function BalanceLedger({ entries, incomeKind }: BalanceLedgerProps) {
  const t = useTranslations('settingsCenter.ledger');
  const [filter, setFilter] = React.useState<LedgerFilter>('all');
  const [expanded, setExpanded] = React.useState<Set<string>>(() => new Set());

  const items = groupLedger(entries, filter);
  const incomeLabel = t(`income.${incomeKind}`);
  const options = (['all', 'income', 'payout'] as const).map((value) => ({
    value,
    label: value === 'income' ? incomeLabel : t(`filters.${value}`)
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

  function typeLabel(type: LedgerEntryType): string {
    return type === 'income' ? incomeLabel : t(`types.${type}`);
  }

  function renderRow(entry: LedgerEntry, nested = false) {
    // Success rows only move Processing, so spell that out under the reference
    const processingNote =
      entry.availableChange === 0 && entry.processingChange !== 0
        ? ` · ${t('processingNote', { amount: formatSigned(entry.processingChange) })}`
        : '';
    return (
      <tr key={entry.id} className={cn(nested && '[&>td]:bg-z-sunken')}>
        <ZTd className='num text-z-muted'>{entry.at}</ZTd>
        <ZTd>
          <div className='text-[13px] font-medium'>{typeLabel(entry.type)}</div>
          <div className='text-z-muted font-mono text-[11px]'>
            {entry.reference}
            {processingNote}
          </div>
        </ZTd>
        <ZTd align='right' className={cn('font-semibold', changeClass(entry.availableChange))}>
          {formatSigned(entry.availableChange)}
        </ZTd>
        <ZTd align='right' className={cn(entry.availableAfter < 0 && 'text-z-down-text')}>
          {entry.availableAfter < 0
            ? formatSigned(entry.availableAfter)
            : formatAmount(entry.availableAfter)}
        </ZTd>
        <ZTd align='right' className={cn(entry.processingAfter === 0 && 'text-z-muted')}>
          {formatAmount(entry.processingAfter)}
        </ZTd>
      </tr>
    );
  }

  function renderGap(item: Extract<LedgerItem, { kind: 'gap' }>) {
    const open = expanded.has(item.id);
    const hiddenLabel = filter === 'payout' ? incomeLabel : t('filters.payout');
    return (
      <React.Fragment key={item.id}>
        <tr>
          <ZTd colSpan={5} className='py-2'>
            <button
              type='button'
              aria-expanded={open}
              aria-label={t(open ? 'gap.hideAria' : 'gap.showAria', {
                count: item.entries.length,
                label: hiddenLabel
              })}
              onClick={() => toggleGap(item.id)}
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
        {open && item.entries.map((entry) => renderRow(entry, true))}
      </React.Fragment>
    );
  }

  return (
    <ZCard span={8} aria-label={t('title')}>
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
        <>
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
                  item.kind === 'row' ? renderRow(item.entry) : renderGap(item)
                )}
              </tbody>
            </ZTable>
          </MotionSwap>
          <div className='text-z-muted border-z-line flex gap-2 border-t px-6 py-4 text-[11px]'>
            <Icons.zInfo size={14} className='shrink-0' />
            <span>{t('note')}</span>
          </div>
        </>
      )}
    </ZCard>
  );
}
