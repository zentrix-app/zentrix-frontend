import { redirect } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { DEFAULT_TRADE_TICKET } from '@/features/trades/data/mock';
import { TradesEmptyView } from '@/features/trades/components/trades-empty-view';
import { getViewPersona } from '@/lib/view-persona.server';

// No trade list yet: open the sample trade; unlinked traders have none
export default async function TradesPage() {
  const persona = await getViewPersona();
  if (persona !== 'f2-unlinked') {
    redirect(`${ROUTES.DASHBOARD.TRADES}/${DEFAULT_TRADE_TICKET}`);
  }

  return <TradesEmptyView />;
}
