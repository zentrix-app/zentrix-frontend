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
  isLoading: boolean;
  onChange: (patch: Partial<LedgerFiltersState>) => void;
  onReset: () => void;
}

export function TradesLedgerFilters({
  filters,
  members,
  showTraderColumn,
  resultCount,
  isLoading,
  onChange,
  onReset
}: TradesLedgerFiltersProps) {
  const t = useTranslations('trade.list');
  const showMembers = showTraderColumn && members.length > 0;
  const controls = { filters, members, showMembers, onChange };

  return (
    // Phones keep this row under the sticky app header (56px and its border) while the list scrolls
    <div className='border-z-line-soft bg-z-surface flex flex-wrap items-center gap-2.5 border-b px-6 pt-3 pb-4 max-[700px]:sticky max-[700px]:top-[calc(57px+env(safe-area-inset-top))] max-[700px]:z-20 max-[700px]:flex-nowrap max-[700px]:px-4 max-[700px]:py-2.5'>
      <div className='relative min-w-[220px] flex-1 max-[700px]:min-w-0'>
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

      <div className='contents max-[700px]:hidden'>
        <TradesLedgerFilterControls {...controls} />
      </div>
      <TradesFilterSheet
        {...controls}
        resultCount={resultCount}
        isLoading={isLoading}
        onReset={onReset}
      />
    </div>
  );
}
