'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ExportButton } from '@/components/zentrix/export-button';
import { ZPagination } from '@/components/zentrix/pagination';
import { ZButton, ZCardHeader, ZPill } from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { useAppUser } from '@/lib/auth';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { FALLBACK_TRADE_SCOPE, TRADE_QUERY_KEYS } from '../constants';
import { loadTradesForExport, tradeExportColumns } from '../export';
import { buildTradesFilterSearchParams, filterTrades, summarizeFilteredTrades } from '../ledger';
import type { PaginationMeta } from '@/lib/services/service-types';
import {
  TradeMemberTierEnum,
  TradeTypeFilterEnum,
  type TradeListItem,
  type TradeMemberOption,
  type TradeScopeEnum,
  type TradesLedgerFilters as LedgerFiltersState
} from '../types';
import { TradesLedgerCards } from './trades-ledger-cards';
import { TIER_LABEL_KEY, TIER_PILL_TONE } from './trades-ledger-filter-controls';
import { TradesLedgerFilters } from './trades-ledger-filters';
import { TradesLedgerTable } from './trades-ledger-table';

const EMPTY_FILTERS: LedgerFiltersState = {
  traderId: '',
  agentId: '',
  account: '',
  type: TradeTypeFilterEnum.ALL,
  query: ''
};

interface TradesLedgerProps {
  trades: TradeListItem[];
  members?: TradeMemberOption[];
  initialFilters?: Partial<LedgerFiltersState>;
  showTraderColumn?: boolean;
  scope?: TradeScopeEnum;
  pagination?: PaginationMeta;
}

function syncBrowserUrl(next: LedgerFiltersState): void {
  if (typeof window === 'undefined') return;
  const qs = buildTradesFilterSearchParams(next).toString();
  const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
  window.history.replaceState(null, '', nextUrl);
}

export function TradesLedger({
  trades,
  members = [],
  initialFilters,
  showTraderColumn = false,
  scope = FALLBACK_TRADE_SCOPE,
  pagination
}: TradesLedgerProps) {
  const t = useTranslations('trade.list');
  const { user } = useAppUser();

  const resolvedInitial = React.useMemo<LedgerFiltersState>(
    () => ({ ...EMPTY_FILTERS, ...initialFilters }),
    [initialFilters]
  );

  const [filters, setFilters] = React.useState<LedgerFiltersState>(resolvedInitial);

  React.useEffect(() => {
    setFilters(resolvedInitial);
  }, [resolvedInitial]);

  const memberById = React.useMemo(
    () => new Map(members.map((member) => [member.id, member])),
    [members]
  );

  const filteredTrades = React.useMemo(
    () => filterTrades(trades, filters, memberById),
    [trades, filters, memberById]
  );

  const summary = React.useMemo(() => summarizeFilteredTrades(filteredTrades), [filteredTrades]);

  const applyFilters = (next: LedgerFiltersState) => {
    setFilters(next);
    syncBrowserUrl(next);
  };
  const handleFilterChange = (patch: Partial<LedgerFiltersState>) =>
    applyFilters({ ...filters, ...patch });
  const handleReset = () => applyFilters(EMPTY_FILTERS);

  const selectedTrader = filters.traderId ? memberById.get(filters.traderId) : undefined;
  const selectedAgent = filters.agentId ? memberById.get(filters.agentId) : undefined;
  const activeScopeLabel = selectedTrader
    ? selectedTrader.name
    : selectedAgent
      ? t('branchPrefix', { name: selectedAgent.name })
      : filters.account || null;
  const activeTier = selectedTrader?.tier ?? (selectedAgent ? TradeMemberTierEnum.F1 : undefined);
  const activeTierKey = activeTier ? TIER_LABEL_KEY.get(activeTier) : undefined;

  const hasActiveFilters = Boolean(
    filters.traderId ||
    filters.agentId ||
    filters.account ||
    filters.query.trim() ||
    filters.type !== TradeTypeFilterEnum.ALL
  );

  return (
    <div>
      <ZCardHeader
        className='max-[700px]:px-4'
        title={
          <span className='flex flex-wrap items-center gap-x-2.5 gap-y-1'>
            <span>{t('title')}</span>
            <span className='num text-z-muted text-[12px] font-normal'>
              {t('summaryLine', {
                count: summary.count,
                lots: formatAmount(summary.totalLots),
                rebate: formatSigned(summary.totalRebateUsd)
              })}
            </span>
            {activeScopeLabel && (
              <ZPill
                tone={activeTier ? (TIER_PILL_TONE.get(activeTier) ?? 'pri') : 'pri'}
                className='h-5 max-w-[260px] text-[11px]'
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
              onClick={handleReset}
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
              columns={tradeExportColumns(t, scope)}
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
        onChange={handleFilterChange}
        onReset={handleReset}
      />

      <TradesLedgerTable
        trades={filteredTrades}
        scope={scope}
        showTraderColumn={showTraderColumn}
        onSelectTrader={(traderId) => handleFilterChange({ traderId })}
      />
      <TradesLedgerCards trades={filteredTrades} showTrader={showTraderColumn} />
      {filteredTrades.length === 0 && (
        <div className='text-z-muted flex flex-col items-center gap-3 px-4 py-10 text-center text-[13px]'>
          <span>{t('emptyFiltered')}</span>
          <ZButton type='button' size='sm' onClick={handleReset}>
            {t('resetFilters')}
          </ZButton>
        </div>
      )}
      <ZPagination
        pagination={pagination}
        getHref={(targetPage) => {
          const qs = buildTradesFilterSearchParams(filters);
          if (targetPage > 1) qs.set(TRADE_QUERY_KEYS.PAGE, String(targetPage));
          const queryStr = qs.toString();
          return queryStr ? `${ROUTES.DASHBOARD.TRADES}?${queryStr}` : ROUTES.DASHBOARD.TRADES;
        }}
      />
    </div>
  );
}
