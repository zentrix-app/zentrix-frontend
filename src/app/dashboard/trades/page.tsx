import { ROUTES } from '@/config/routes';
import { TradeFetchStatus } from '@/features/trades/types';
import { TradesEmptyView } from '@/features/trades/components/trades-empty-view';
import { TradesListView } from '@/features/trades/components/trades-list-view';
import { fetchTradesListForViewer, redirectToSignIn } from '@/features/trades/server/load-trade';
import { getViewPersona } from '@/lib/view-persona.server';
import { ViewPersona } from '@/lib/view-persona';

export default async function TradesPage() {
  const persona = await getViewPersona();
  if (persona === ViewPersona.F2_UNLINKED) return <TradesEmptyView />;

  const result = await fetchTradesListForViewer();
  if (result.status === TradeFetchStatus.UNAUTHORIZED) redirectToSignIn(ROUTES.DASHBOARD.TRADES);
  if (result.status === TradeFetchStatus.ERROR) throw new Error(result.message);
  if (result.trades.length === 0) return <TradesEmptyView />;

  return <TradesListView trades={result.trades} />;
}
