'use client';

import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { zFieldClass } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import type { TradeMemberOption, TradesLedgerFilters as LedgerFiltersState } from '../types';
import { TradesFilterSheet } from './trades-filter-sheet';
import { TradesLedgerFilterControls } from './trades-ledger-filter-controls';

interface TradesLedgerFiltersProps {
  filters: LedgerFiltersState;
  members: TradeMemberOption[];
  showTraderColumn: boolean;
  resultCount: number;
  onChange: (patch: Partial<LedgerFiltersState>) => void;
  onReset: () => void;
}

export function TradesLedgerFilters({
  filters,
  members,
  showTraderColumn,
  resultCount,
  onChange,
  onReset
}: TradesLedgerFiltersProps) {
  const t = useTranslations('trade.list');
  // Without member filters only the type switch remains, so phones keep it inline
  const showMembers = showTraderColumn && members.length > 0;
  const controls = { filters, members, showMembers, onChange };

  return (
    <div className='border-z-line-soft flex flex-wrap items-center gap-2.5 border-b px-6 pt-3 pb-4 max-[700px]:px-4'>
      <div
        className={cn(
          'relative min-w-[220px] flex-1',
          showMembers ? 'max-[700px]:min-w-0' : 'max-[700px]:basis-full'
        )}
      >
        <span className='text-z-muted pointer-events-none absolute inset-y-0 left-[13px] flex items-center'>
          <Icons.zSearch size={16} />
        </span>
        <input
          type='search'
          value={filters.query}
          aria-label={t('searchAria')}
          placeholder={t('searchPlaceholder')}
          onChange={(e) => onChange({ query: e.target.value })}
          className={cn(zFieldClass, 'h-10 pl-10 text-sm max-[700px]:h-11')}
        />
      </div>

      <div className={cn('contents', showMembers && 'max-[700px]:hidden')}>
        <TradesLedgerFilterControls {...controls} />
      </div>
      {showMembers && (
        <TradesFilterSheet {...controls} resultCount={resultCount} onReset={onReset} />
      )}
    </div>
  );
}
