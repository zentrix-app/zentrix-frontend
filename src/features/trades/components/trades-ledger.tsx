'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ExportButton } from '@/components/zentrix/export-button';
import { ZPagination } from '@/components/zentrix/pagination';
import { ZButton, ZCardHeader, ZPill } from '@/components/zentrix/primitives';
import { useAppUser } from '@/lib/auth';
import { cn } from '@/lib/utils';
import { FALLBACK_TRADE_SCOPE } from '../constants';
import { loadTradesForExport, tradeExportColumns } from '../export';
import {
  DEFAULT_FILTERS,
  filterTrades,
  hasActiveTradesFilters,
  hasOwnShares,
  tradesLedgerHref
} from '../ledger';
import type { PaginationMeta } from '@/lib/services/service-types';
import {
  TradeMemberTierEnum,
  TradeTypeFilterEnum,
  type TradeListItem,
  type TradeMemberOption,
  type TradeScope
} from '../types';
import { useRememberLedger } from '../ledger-return';
import { useTradesFilters } from '../use-trades-filters';
import { TradesLedgerCards } from './trades-ledger-cards';
import { TIER_LABEL_KEY, TIER_PILL_TONE } from './trades-ledger-filter-controls';
import { TradesLedgerFilters } from './trades-ledger-filters';
import { TradesLedgerTable } from './trades-ledger-table';

interface TradesLedgerProps {
  trades: TradeListItem[];
  members?: TradeMemberOption[];
  showTraderColumn?: boolean;
  scope?: TradeScope;
  pagination?: PaginationMeta;
}

export function TradesLedger({
  trades,
  members = [],
  showTraderColumn = false,
  scope = FALLBACK_TRADE_SCOPE,
  pagination
}: TradesLedgerProps) {
  const t = useTranslations('trade.list');
  const { user } = useAppUser();

  const { filters, isLoading, changeFilters, resetFilters } = useTradesFilters();
  useRememberLedger(tradesLedgerHref(filters, pagination?.page));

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
          <div className='flex items-center gap-2'>
            <ZButton
              type='button'
              size='sm'
              aria-hidden={!hasActiveFilters}
              tabIndex={hasActiveFilters ? 0 : -1}
              onClick={resetFilters}
              className={cn(
                'shrink-0 transition-opacity duration-150',
                !hasActiveFilters && 'pointer-events-none opacity-0 max-[700px]:hidden'
              )}
            >
              <Icons.close size={13} />
              {t('resetFilters')}
            </ZButton>
            <ExportButton
              size='sm'
              label={t('export')}
              fileName='zentrix-trades'
              columns={tradeExportColumns(t, scope, ownShares, filters.type)}
              disabled={!user}
              loadRows={() => (user ? loadTradesForExport(user, filters, members) : [])}
            />
          </div>
        }
      />

      <TradesLedgerFilters
        filters={filters}
        members={members}
        showTraderColumn={showTraderColumn}
        resultCount={filteredTrades.length}
        onChange={changeFilters}
        onReset={resetFilters}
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
            <span>
              {t(
                filters.type === TradeTypeFilterEnum.CLAWBACK && !hasActiveFilters
                  ? 'emptyRecalls'
                  : 'emptyFiltered'
              )}
            </span>
            {hasActiveFilters && (
              <ZButton type='button' size='sm' onClick={resetFilters}>
                {t('resetFilters')}
              </ZButton>
            )}
          </div>
        )}
        <ZPagination
          pagination={pagination}
          getHref={(targetPage) => tradesLedgerHref(filters, targetPage)}
        />
      </div>
    </div>
  );
}
