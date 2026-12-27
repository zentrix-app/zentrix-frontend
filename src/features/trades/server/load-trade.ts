import { notFound, redirect } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { networkService } from '@/features/network/service';
import { ApiError, isUnsupportedEndpointError } from '@/lib/services/api-error';
import { getServerAuthRequestOptions } from '@/lib/services/server-auth';
import type { PaginationMeta } from '@/lib/services/service-types';
import { tierOfPersona } from '@/lib/view-persona';
import { getServerAuthUser, getViewPersona } from '@/lib/view-persona.server';
import { DEFAULT_EARNINGS_DAYS, TRADE_CONSTANTS } from '../constants';
import type { EarningsSummary, MyRates } from '../earnings-types';
import {
  DEFAULT_FILTERS,
  buildMemberDirectory,
  enrichTradesWithMembers,
  toTradeListQuery
} from '../ledger';
import { tradesService } from '../service';
import {
  TradeFetchStatus,
  type TradeFetchResult,
  type TradeListItem,
  type TradeMemberOption,
  type TradesLedgerFilters,
  type TradesListFetchResult,
  type TradeView
} from '../types';

// Fetches a trade in the signed-in caller's scope, forwarding their auth from cookies
export async function fetchTradeForViewer(ticket: string): Promise<TradeFetchResult> {
  const [persona, user, authOptions] = await Promise.all([
    getViewPersona(),
    getServerAuthUser(),
    getServerAuthRequestOptions()
  ]);
  return tradesService.getTrade(ticket, user, persona, authOptions);
}

// Fetches recent trades in the signed-in caller's scope
export async function fetchTradesListForViewer(
  limit: number = TRADE_CONSTANTS.DEFAULT_PAGE_SIZE
): Promise<TradesListFetchResult> {
  const [user, authOptions] = await Promise.all([
    getServerAuthUser(),
    getServerAuthRequestOptions()
  ]);
  return tradesService.listTrades(user, limit, authOptions);
}

/** Undefined when the backend has no such endpoint yet, null when loading failed. */
export async function fetchEarningsForViewer(): Promise<EarningsSummary | null | undefined> {
  const authOptions = await getServerAuthRequestOptions();
  try {
    return await tradesService.getEarningsSummary(DEFAULT_EARNINGS_DAYS, authOptions);
  } catch (error) {
    return isUnsupportedEndpointError(error) ? undefined : null;
  }
}

/** Null when unknown: the page then says nothing about rates. */
export async function fetchRatesForViewer(): Promise<MyRates | null> {
  return tradesService.getMyRates(await getServerAuthRequestOptions()).catch(() => null);
}

export type TradesLedgerLoadResult =
  | {
      status: TradeFetchStatus.OK;
      trades: TradeListItem[];
      members: TradeMemberOption[];
      showTraderColumn: boolean;
      pagination?: PaginationMeta;
    }
  | { status: TradeFetchStatus.UNAUTHORIZED }
  | { status: TradeFetchStatus.ERROR; message: string; statusCode?: number };

// Fetches recent trades plus optional downline directory for F0/F1 agency attribution
export async function fetchTradesLedgerContext(
  limit: number = TRADE_CONSTANTS.DEFAULT_PAGE_SIZE,
  page: number = 1,
  filters: TradesLedgerFilters = DEFAULT_FILTERS
): Promise<TradesLedgerLoadResult> {
  const [persona, user, authOptions] = await Promise.all([
    getViewPersona(),
    getServerAuthUser(),
    getServerAuthRequestOptions()
  ]);

  const showTraderColumn = tierOfPersona(persona) !== 'F2';
  const canLoadTree = showTraderColumn && Boolean(user?.tenantId && user?.tenantUserId);

  const [tradesResult, tree] = await Promise.all([
    tradesService.listTrades(user, limit, authOptions, {
      ...toTradeListQuery(filters),
      page,
      pageSize: limit
    }),
    canLoadTree
      ? networkService
          .getDownlineTree(user!.tenantId!, user!.tenantUserId!, authOptions)
          .catch(() => null)
      : Promise.resolve(null)
  ]);

  if (tradesResult.status !== TradeFetchStatus.OK) return tradesResult;

  const directory = buildMemberDirectory(tree, user?.tenantUserId);
  const { trades, members } = enrichTradesWithMembers(tradesResult.trades, directory);
  return {
    status: TradeFetchStatus.OK,
    trades,
    members,
    showTraderColumn,
    pagination: tradesResult.pagination
  };
}

const HTTP_UNAUTHORIZED = 401;
const HTTP_SERVER_ERROR = 500;

/** Lets the error boundary translate the failure by its status. */
export function throwLoadFailure({
  message,
  statusCode = HTTP_SERVER_ERROR
}: {
  message: string;
  statusCode?: number;
}): never {
  throw new ApiError({ message, statusCode });
}

export async function redirectToSignIn(returnPath: string): Promise<never> {
  // The proxy sends a token that has not expired back from sign-in, so a redirect would loop
  if (await getServerAuthUser()) {
    throwLoadFailure({ message: 'Session refused', statusCode: HTTP_UNAUTHORIZED });
  }
  redirect(`${ROUTES.AUTH.SIGN_IN}?redirect_url=${encodeURIComponent(returnPath)}`);
}

// Turns non-OK results into Next control flow: 404 page, sign-in redirect or error boundary
export async function unwrapTradeResult(
  result: TradeFetchResult,
  returnPath: string
): Promise<TradeView> {
  if (result.status === TradeFetchStatus.OK) return result.trade;
  if (result.status === TradeFetchStatus.NOT_FOUND) notFound();
  if (result.status === TradeFetchStatus.UNAUTHORIZED) return redirectToSignIn(returnPath);
  return throwLoadFailure(result);
}
