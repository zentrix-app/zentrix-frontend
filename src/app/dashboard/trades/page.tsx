import { redirect } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { TradesEmptyView } from '@/features/trades/components/trades-empty-view';
import { TradesListView } from '@/features/trades/components/trades-list-view';
import { FALLBACK_TRADE_SCOPE, SCOPE_BY_PERSONA } from '@/features/trades/constants';
import { DEFAULT_DATE_RANGE } from '@/features/trades/date-range';
import { hasActiveTradesFilters } from '@/features/trades/ledger';
import {
  parseLedgerPosition,
  parseTradesLedgerFilters,
  tradesLedgerHref
} from '@/features/trades/ledger-url';
import {
  fetchTradesLedgerContext,
  redirectToSignIn,
  throwLoadFailure,
  viewerHasTrades
} from '@/features/trades/server/load-trade';
import { TradeFetchStatus } from '@/features/trades/types';
import { ViewPersona } from '@/lib/view-persona';
import { getViewPersona } from '@/lib/view-persona.server';

interface TradesPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function TradesPage({ searchParams }: TradesPageProps) {
  const persona = await getViewPersona();
  if (persona === ViewPersona.F2_UNLINKED) return <TradesEmptyView showLinkForm />;

  const resolvedParams = searchParams ? await searchParams : undefined;
  const { page, size, asOf } = parseLedgerPosition(resolvedParams);
  const filters = parseTradesLedgerFilters(resolvedParams);
  const result = await fetchTradesLedgerContext(size, page, filters, asOf);

  if (result.status === TradeFetchStatus.UNAUTHORIZED) {
    return redirectToSignIn(ROUTES.DASHBOARD.TRADES);
  }
  if (result.status === TradeFetchStatus.ERROR) throwLoadFailure(result);

  if (result.trades.length === 0) {
    const lastPage = result.pagination?.total_pages ?? 0;
    if (lastPage > 0 && page > lastPage) {
      redirect(tradesLedgerHref(filters, { page: lastPage, size, asOf }));
    }
    // An empty range says nothing about older trades
    const isFiltered = hasActiveTradesFilters({ ...filters, range: DEFAULT_DATE_RANGE });
    if (!isFiltered && !(await viewerHasTrades())) return <TradesEmptyView />;
  }

  return (
    <TradesListView
      trades={result.trades}
      members={result.members}
      showTraderColumn={result.showTraderColumn}
      scope={SCOPE_BY_PERSONA.get(persona) ?? FALLBACK_TRADE_SCOPE}
      pagination={result.pagination}
      snapshotAt={result.snapshotAt}
    />
  );
}
