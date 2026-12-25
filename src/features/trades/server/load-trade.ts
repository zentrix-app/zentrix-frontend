import { notFound, redirect } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { networkService } from '@/features/network/service';
import { ApiError } from '@/lib/services/api-error';
import { getServerAuthRequestOptions } from '@/lib/services/server-auth';
import type { PaginationMeta, RequestOptions } from '@/lib/services/service-types';
import type { AuthUser } from '@/lib/auth/types';
import { tierOfPersona } from '@/lib/view-persona';
import { getServerAuthUser, getViewPersona } from '@/lib/view-persona.server';
import { TRADE_CONSTANTS } from '../constants';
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
  type TradeListQueryFilters,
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

/**
 * Digits may also be an account number and a pair may miss the broker's suffix. When the backend
 * finds nothing for the text, load the page without it and let the ledger search what it shows.
 */
async function listMatchingTrades(
  user: AuthUser | null,
  authOptions: RequestOptions,
  query: TradeListQueryFilters
): Promise<TradesListFetchResult> {
  const limit = query.pageSize;
  const result = await tradesService.listTrades(user, limit, authOptions, query);
  const hasText = Boolean(query.symbol || query.search);
  if (!hasText || result.status !== TradeFetchStatus.OK) return result;
  if (result.trades.length > 0 || result.pagination?.total_items) return result;

  const { symbol: _symbol, search: _search, ...withoutText } = query;
  return tradesService.listTrades(user, limit, authOptions, withoutText);
}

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
    listMatchingTrades(user, authOptions, {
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

  const directory = buildMemberDirectory(tree);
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
