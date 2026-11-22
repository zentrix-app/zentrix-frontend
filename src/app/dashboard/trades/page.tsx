import { redirect } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { DEFAULT_TRADE_TICKET } from '@/features/trades/constants';
import { tradesService } from '@/features/trades/service';
import { TradesEmptyView } from '@/features/trades/components/trades-empty-view';
import { getViewPersona } from '@/lib/view-persona.server';

export default async function TradesPage() {
  const persona = await getViewPersona();
  if (persona !== 'f2-unlinked') {
    const trade = await tradesService.getTrade(DEFAULT_TRADE_TICKET, persona);
    if (trade) {
      redirect(`${ROUTES.DASHBOARD.TRADES}/${DEFAULT_TRADE_TICKET}`);
    }
  }

  return <TradesEmptyView />;
}
