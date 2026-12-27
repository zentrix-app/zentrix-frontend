'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ExportButton } from '@/components/zentrix/export-button';
import { ZPagination } from '@/components/zentrix/pagination';
import { ZButton, ZCardHeader, ZPill } from '@/components/zentrix/primitives';
import { useAppUser } from '@/lib/auth';
import { cn } from '@/lib/utils';
import { FALLBACK_TRADE_SCOPE, TRADE_PAGE_SIZES } from '../constants';
import { loadTradesForExport, tradeExportColumns } from '../export';
import { DEFAULT_FILTERS, filterTrades, hasActiveTradesFilters, hasOwnShares } from '../ledger';
import { tradesLedgerHref } from '../ledger-url';
import type { PaginationMeta } from '@/lib/services/service-types';
import {
  TradeDateRange,
  TradeMemberTierEnum,
  TradeTypeFilterEnum,
  type TradeListItem,
  type TradeMemberOption,
  type TradeScope
} from '../types';
import { useRememberLedger } from '../ledger-return';
import { useTradesFilters } from '../use-trades-filters';
import { TradesCustomDates, TradesDateRangeSelect } from './trades-date-range';
import { TradesLedgerCards } from './trades-ledger-cards';
import { TIER_LABEL_KEY, TIER_PILL_TONE } from './trades-ledger-filter-controls';
import { TradesLedgerFilters } from './trades-ledger-filters';
import { TradesLedgerTable } from './trades-ledger-table';
import { TradesSnapshotBar } from './trades-snapshot-bar';

interface TradesLedgerProps {
  trades: TradeListItem[];
  members?: TradeMemberOption[];
  showTraderColumn?: boolean;
  scope?: TradeScope;
  pagination?: PaginationMeta;
  // Where the next pages are cut off, so new trades do not shift them
  snapshotAt?: string;
  // Close time of the viewer's newest trade
  latestAt?: string;
}

export function TradesLedger({
  trades,
  members = [],
  showTraderColumn = false,
  scope = FALLBACK_TRADE_SCOPE,
  pagination,
  snapshotAt,
  latestAt
}: TradesLedgerProps) {
  const t = useTranslations('trade.list');
  const { user } = useAppUser();

  const { filters, size, asOf, isLoading, changeFilters, changeSize, resetFilters } =
    useTradesFilters();
  useRememberLedger(tradesLedgerHref(filters, { page: pagination?.page, size, asOf }));

  const memberById = React.useMemo(
    () => new Map(members.map((member) => [member.id, member])),
    [members]
  );

  const filteredTrades = filterTrades(trades, filters, memberById);
  const ownShares = hasOwnShares(trades);
  // A trader with one account needs no account number on every row
  const showAccount =
    !showTraderColumn && new Set(trades.map((item) => item.tradingAccountNumber)).size > 1;

  const selectedTrader = filters.traderId ? memberById.get(filters.traderId) : undefined;
  const selectedAgent = filters.agentId ? memberById.get(filters.agentId) : undefined;
  const activeScopeLabel = selectedTrader
    ? selectedTrader.name
    : selectedAgent
      ? t('branchPrefix', { name: selectedAgent.name })
      : filters.account || null;
  const activeTier = selectedTrader?.tier ?? (selectedAgent ? TradeMemberTierEnum.F1 : undefined);
  const activeTierKey = activeTier ? TIER_LABEL_KEY.get(activeTier) : undefined;

  const hasActiveFilters = hasActiveTradesFilters({ ...filters, type: DEFAULT_FILTERS.type });
  // Only the whole unfiltered history can tell that nothing was ever recalled
  const neverRecalled =
    filters.type === TradeTypeFilterEnum.CLAWBACK &&
    filters.range === TradeDateRange.ALL &&
    !hasActiveTradesFilters({
      ...filters,
      type: DEFAULT_FILTERS.type,
      range: DEFAULT_FILTERS.range
    });

  return (
    <div>
      <ZCardHeader
        className='max-[700px]:px-4'
        title={
          <span className='flex flex-wrap items-center gap-x-2.5 gap-y-1'>
            <span>{t('title')}</span>
            {activeScopeLabel && (
              <ZPill
                tone={activeTier ? (TIER_PILL_TONE.get(activeTier) ?? 'pri') : 'pri'}
                // Wide screens name the member in the select of the filter row
                className={cn(
                  'h-5 max-w-[260px] text-[11px]',
                  (selectedTrader || selectedAgent) && 'min-[701px]:hidden'
                )}
              >
                <span className='truncate'>
                  {t('filteringFor')}: {activeScopeLabel}
                </span>
                {activeTierKey && <span className='opacity-75'>· {t(activeTierKey)}</span>}
              </ZPill>
            )}
          </span>
        }
        action={
          <div className='flex flex-wrap items-center gap-2'>
            <ZButton
              type='button'
              size='sm'
              aria-hidden={!hasActiveFilters}
              tabIndex={hasActiveFilters ? 0 : -1}
              onClick={resetFilters}
              className={cn(
                'shrink-0 transition-opacity duration-150 max-[700px]:order-last',
                !hasActiveFilters && 'pointer-events-none opacity-0 max-[700px]:hidden'
              )}
            >
              <Icons.close size={13} />
              {t('resetFilters')}
            </ZButton>
            <TradesDateRangeSelect filters={filters} onChange={changeFilters} />
            <ExportButton
              size='sm'
              label={t('export')}
              fileName='zentrix-trades'
              columns={tradeExportColumns(t, scope, ownShares, filters.type)}
              disabled={!user}
              loadRows={() => (user ? loadTradesForExport(user, filters, members, asOf) : [])}
            />
          </div>
        }
      >
        <TradesCustomDates filters={filters} onChange={changeFilters} />
      </ZCardHeader>

      <TradesLedgerFilters
        filters={filters}
        members={members}
        showTraderColumn={showTraderColumn}
        resultCount={pagination?.total_items ?? filteredTrades.length}
        isLoading={isLoading}
        onChange={changeFilters}
        onReset={resetFilters}
      />

      <TradesSnapshotBar
        asOf={asOf}
        latestAt={latestAt}
        latestHref={tradesLedgerHref(filters, { size })}
      />

      <div
        aria-busy={isLoading}
        className={cn('transition-opacity duration-150', isLoading && 'opacity-60')}
      >
        <TradesLedgerTable
          trades={filteredTrades}
          scope={scope}
          showTraderColumn={showTraderColumn}
          showAccount={showAccount}
          ownShares={ownShares}
        />
        <TradesLedgerCards
          trades={filteredTrades}
          scope={scope}
          showTrader={showTraderColumn}
          showAccount={showAccount}
          ownShares={ownShares}
        />
        {filteredTrades.length === 0 && (
          <div className='text-z-muted flex flex-col items-center gap-3 px-4 py-10 text-center text-[13px]'>
            <span>{t(neverRecalled ? 'emptyRecalls' : 'emptyFiltered')}</span>
            <div className='flex flex-wrap justify-center gap-2'>
              {filters.range !== TradeDateRange.ALL && (
                <ZButton
                  type='button'
                  size='sm'
                  variant='soft'
                  onClick={() => changeFilters({ range: TradeDateRange.ALL, from: '', to: '' })}
                >
                  {t('searchAllTime')}
                </ZButton>
              )}
              {hasActiveFilters && (
                <ZButton type='button' size='sm' onClick={resetFilters}>
                  {t('resetFilters')}
                </ZButton>
              )}
            </div>
          </div>
        )}
        <ZPagination
          pagination={pagination}
          getHref={(page) =>
            tradesLedgerHref(filters, { page, size, asOf: page === 1 ? asOf : snapshotAt })
          }
          pageSizes={TRADE_PAGE_SIZES}
          onPageSizeChange={changeSize}
        />
      </div>
    </div>
  );
}
