import { ROUTES } from '@/config/routes';
import { TradesEmptyView } from '@/features/trades/components/trades-empty-view';
import { TradesListView } from '@/features/trades/components/trades-list-view';
import { parseTradesLedgerFilters } from '@/features/trades/ledger';
import { fetchTradesLedgerContext, redirectToSignIn } from '@/features/trades/server/load-trade';
import { TradeFetchStatus } from '@/features/trades/types';
import { ViewPersona } from '@/lib/view-persona';
import { getViewPersona } from '@/lib/view-persona.server';

interface TradesPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function TradesPage({ searchParams }: TradesPageProps) {
  const persona = await getViewPersona();
  if (persona === ViewPersona.F2_UNLINKED) return <TradesEmptyView showLinkForm />;

  const [resolvedParams, result] = await Promise.all([
    searchParams ?? Promise.resolve(undefined),
    fetchTradesLedgerContext()
  ]);

  if (result.status === TradeFetchStatus.UNAUTHORIZED) redirectToSignIn(ROUTES.DASHBOARD.TRADES);
  if (result.status === TradeFetchStatus.ERROR) throw new Error(result.message);
  if (result.trades.length === 0) return <TradesEmptyView />;

  const initialFilters = parseTradesLedgerFilters(resolvedParams);

  return (
    <TradesListView
      trades={result.trades}
      members={result.members}
      initialFilters={initialFilters}
      showTraderColumn={result.showTraderColumn}
    />
  );
}
