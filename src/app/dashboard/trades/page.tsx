import { ROUTES } from '@/config/routes';
import { TradesEmptyView } from '@/features/trades/components/trades-empty-view';
import { TradesListView } from '@/features/trades/components/trades-list-view';
import {
  FALLBACK_TRADE_SCOPE,
  SCOPE_BY_PERSONA,
  TRADE_CONSTANTS,
  TRADE_QUERY_KEYS
} from '@/features/trades/constants';
import { hasActiveTradesFilters, parseTradesLedgerFilters } from '@/features/trades/ledger';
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

function parsePageParam(raw?: Record<string, string | string[] | undefined>): number {
  const val = raw?.[TRADE_QUERY_KEYS.PAGE];
  const str = Array.isArray(val) ? val[0] : val;
  const parsed = Number.parseInt(str ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

export default async function TradesPage({ searchParams }: TradesPageProps) {
  const persona = await getViewPersona();
  const resolvedParams = searchParams ? await searchParams : undefined;
  const page = parsePageParam(resolvedParams);
  const filters = parseTradesLedgerFilters(resolvedParams);
  const [result, earnings, rates] = await Promise.all([
    fetchTradesLedgerContext(TRADE_CONSTANTS.DEFAULT_PAGE_SIZE, page, filters),
    fetchEarningsForViewer(),
    fetchRatesForViewer()
  ]);

  if (result.status === TradeFetchStatus.UNAUTHORIZED) {
    return redirectToSignIn(ROUTES.DASHBOARD.TRADES);
  }
  if (result.status === TradeFetchStatus.ERROR) throwLoadFailure(result);

  if (result.trades.length === 0 && page === 1 && !hasActiveTradesFilters(filters)) {
    return <TradesEmptyView persona={persona} rates={rates} />;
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
    />
  );
}
