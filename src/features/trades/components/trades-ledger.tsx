'use client';

import * as React from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ExportButton } from '@/components/zentrix/export-button';
import { ZPagination } from '@/components/zentrix/pagination';
import {
  ZButton,
  ZCardHeader,
  ZPill,
  ZTable,
  ZTd,
  ZTh,
  zText
} from '@/components/zentrix/primitives';
import { ROUTES, tradeDetailHref } from '@/config/routes';
import { useAppUser } from '@/lib/auth';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import {
  DEFAULT_TRADE_CURRENCY,
  FALLBACK_TRADE_SCOPE,
  REBATE_LABEL_KEY,
  TRADE_QUERY_KEYS,
  TRADE_TYPE_CLAWBACK,
  unsettledLabelKey
} from '../constants';
import { loadTradesForExport, tradeExportColumns } from '../export';
import { formatTradeDateTime } from '../format';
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
import { TIER_LABEL_KEY, TIER_PILL_TONE, TradesLedgerFilters } from './trades-ledger-filters';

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

  const handleFilterChange = React.useCallback((patch: Partial<LedgerFiltersState>) => {
    setFilters((prev) => {
      const next = { ...prev, ...patch };
      syncBrowserUrl(next);
      return next;
    });
  }, []);

  const handleReset = React.useCallback(() => {
    const next = { ...EMPTY_FILTERS };
    setFilters(next);
    syncBrowserUrl(next);
  }, []);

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

  const colCount = showTraderColumn ? 8 : 7;

  return (
    <div>
      <ZCardHeader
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
          <div className='flex items-center gap-2 max-[700px]:flex-row-reverse'>
            <ZButton
              type='button'
              size='sm'
              aria-hidden={!hasActiveFilters}
              tabIndex={hasActiveFilters ? 0 : -1}
              onClick={handleReset}
              className={cn(
                'shrink-0 transition-opacity duration-150',
                !hasActiveFilters && 'pointer-events-none opacity-0'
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
        onChange={handleFilterChange}
      />

      <ZTable>
        <thead>
          <tr>
            <ZTh>{t('ticket')}</ZTh>
            {showTraderColumn && <ZTh>{t('trader')}</ZTh>}
            <ZTh>{t('symbol')}</ZTh>
            <ZTh>{t('account')}</ZTh>
            <ZTh align='right'>{t('volume')}</ZTh>
            <ZTh align='right'>{t(REBATE_LABEL_KEY[scope])}</ZTh>
            <ZTh>{t('closedAt')}</ZTh>
            <ZTh align='right' />
          </tr>
        </thead>
        <tbody>
          {filteredTrades.map((item) => {
            const isClawback = item.type === TRADE_TYPE_CLAWBACK;
            const tierKey = item.traderTier ? TIER_LABEL_KEY.get(item.traderTier) : undefined;
            const tierTone = item.traderTier
              ? (TIER_PILL_TONE.get(item.traderTier) ?? 'neu')
              : 'neu';

            const pendingKey = unsettledLabelKey(item);

            return (
              <tr key={`${item.type}-${item.ticket}`}>
                <ZTd className={cn(zText.mono, 'font-semibold')}>
                  <Link href={tradeDetailHref(item.ticket)} className={zText.link}>
                    {`#${item.ticket}`}
                  </Link>
                </ZTd>

                {showTraderColumn && (
                  <ZTd>
                    <div className='flex items-center gap-2'>
                      {item.traderId ? (
                        <button
                          type='button'
                          onClick={() => handleFilterChange({ traderId: item.traderId ?? '' })}
                          className='text-z-fg hover:text-z-primary-text cursor-pointer text-left text-[13px] font-medium'
                        >
                          {item.traderName ||
                            t('unknownTrader', { account: item.tradingAccountNumber })}
                        </button>
                      ) : (
                        <span className='text-z-muted text-[13px]'>
                          {item.traderName ||
                            t('unknownTrader', { account: item.tradingAccountNumber })}
                        </span>
                      )}
                      {tierKey && (
                        <ZPill tone={tierTone} className='h-5 px-2 text-[11px]'>
                          {t(tierKey)}
                        </ZPill>
                      )}
                    </div>
                  </ZTd>
                )}

                <ZTd>
                  <span className='flex items-center gap-2 font-semibold'>
                    <span>{item.symbol}</span>
                    <ZPill tone={isClawback ? 'down' : 'up'}>
                      {isClawback ? t('typeClawback') : t('typeTrade')}
                    </ZPill>
                  </span>
                </ZTd>

                <ZTd className={cn(zText.mono, 'text-z-muted')}>{item.tradingAccountNumber}</ZTd>
                <ZTd align='right'>{formatAmount(item.lots)}</ZTd>
                <ZTd
                  align='right'
                  className={cn(
                    'font-semibold',
                    isClawback ? 'text-z-down-text' : 'text-z-up-text'
                  )}
                >
                  {pendingKey ? (
                    <span className='text-z-muted font-normal'>{t(pendingKey)}</span>
                  ) : (
                    <>
                      {formatSigned(item.rebateUsd)} {DEFAULT_TRADE_CURRENCY}
                    </>
                  )}
                </ZTd>
                <ZTd className='text-z-muted'>
                  {item.closeTime ? formatTradeDateTime(item.closeTime) : '—'}
                </ZTd>
                <ZTd align='right'>
                  <ZButton asChild size='sm'>
                    <Link href={tradeDetailHref(item.ticket)}>
                      {t('viewDetail')}
                      <Icons.zChevronRight size={14} />
                    </Link>
                  </ZButton>
                </ZTd>
              </tr>
            );
          })}

          {filteredTrades.length === 0 && (
            <tr>
              <ZTd colSpan={colCount} className='text-z-muted py-10 text-center text-[13px]'>
                <div className='flex flex-col items-center gap-3'>
                  <span>{t('emptyFiltered')}</span>
                  <ZButton type='button' size='sm' onClick={handleReset}>
                    {t('resetFilters')}
                  </ZButton>
                </div>
              </ZTd>
            </tr>
          )}
        </tbody>
      </ZTable>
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
