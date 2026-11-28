import { redirect } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { DEFAULT_TRADE_TICKET } from '@/features/trades/constants';
import { TradeFetchStatus } from '@/features/trades/types';
import { TradesEmptyView } from '@/features/trades/components/trades-empty-view';
import { fetchTradeForViewer, redirectToSignIn } from '@/features/trades/server/load-trade';
import { getViewPersona } from '@/lib/view-persona.server';
import { ViewPersona } from '@/lib/view-persona';

export default async function TradesPage() {
  const persona = await getViewPersona();
  if (persona === ViewPersona.F2_UNLINKED) return <TradesEmptyView />;

  const result = await fetchTradeForViewer(DEFAULT_TRADE_TICKET);
  if (result.status === TradeFetchStatus.OK) {
    redirect(`${ROUTES.DASHBOARD.TRADES}/${DEFAULT_TRADE_TICKET}`);
  }
  if (result.status === TradeFetchStatus.UNAUTHORIZED) redirectToSignIn(ROUTES.DASHBOARD.TRADES);
  if (result.status === TradeFetchStatus.ERROR) throw new Error(result.message);

  return <TradesEmptyView />;
}
