import { redirect } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { TradesEmptyView } from '@/features/trades/components/trades-empty-view';
import { TradesListView } from '@/features/trades/components/trades-list-view';
import { FALLBACK_TRADE_SCOPE, SCOPE_BY_PERSONA } from '@/features/trades/constants';
import {
  parseLedgerPosition,
  parseTradesLedgerFilters,
  tradesLedgerHref
} from '@/features/trades/ledger-url';
import {
  fetchEarningsForViewer,
  fetchRatesForViewer,
  fetchTradesLedgerContext,
  redirectToSignIn,
  throwLoadFailure
} from '@/features/trades/server/load-trade';
import { TradeFetchStatus } from '@/features/trades/types';
import { ViewPersona } from '@/lib/view-persona';
import { getViewPersona } from '@/lib/view-persona.server';

interface TradesPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function TradesPage({ searchParams }: TradesPageProps) {
  const persona = await getViewPersona();
  const resolvedParams = searchParams ? await searchParams : undefined;
  const { page, size, asOf } = parseLedgerPosition(resolvedParams);
  const filters = parseTradesLedgerFilters(resolvedParams);
  const [result, earnings, rates] = await Promise.all([
    fetchTradesLedgerContext(size, page, filters, asOf),
    fetchEarningsForViewer(),
    fetchRatesForViewer()
  ]);

  if (result.status === TradeFetchStatus.UNAUTHORIZED) {
    return redirectToSignIn(ROUTES.DASHBOARD.TRADES);
  }
  if (result.status === TradeFetchStatus.ERROR) throwLoadFailure(result);

  if (result.trades.length === 0) {
    if (result.latestAt === null) return <TradesEmptyView persona={persona} rates={rates} />;

    const lastPage = result.pagination?.total_pages ?? 0;
    if (lastPage > 0 && page > lastPage) {
      redirect(tradesLedgerHref(filters, { page: lastPage, size, asOf }));
    }
    // "Today" left open over midnight has nothing before its cut-off any more
    if (asOf && lastPage === 0) redirect(tradesLedgerHref(filters, { size }));
  }

  return (
    <TradesListView
      trades={result.trades}
      members={result.members}
      showTraderColumn={result.showTraderColumn}
      scope={SCOPE_BY_PERSONA.get(persona) ?? FALLBACK_TRADE_SCOPE}
      pagination={result.pagination}
      earnings={earnings}
      rates={rates}
      hasNoAgent={persona === ViewPersona.F2_UNLINKED}
      snapshotAt={result.snapshotAt}
      latestAt={result.latestAt ?? undefined}
    />
  );
}
