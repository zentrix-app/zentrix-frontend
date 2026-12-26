import { notFound, redirect } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { networkService } from '@/features/network/service';
import { ApiError } from '@/lib/services/api-error';
import { getServerAuthRequestOptions } from '@/lib/services/server-auth';
import type { PaginationMeta } from '@/lib/services/service-types';
import { tierOfPersona } from '@/lib/view-persona';
import { getServerAuthUser, getViewPersona } from '@/lib/view-persona.server';
import { TRADE_CONSTANTS } from '../constants';
import {
  DEFAULT_FILTERS,
  buildMemberDirectory,
  enrichTradesWithMembers,
  toTradeListQuery
} from '../ledger';
import { snapshotTime } from '../ledger-url';
import { tradesService } from '../service';
import {
  TradeFetchStatus,
  type TradeFetchResult,
  type TradeListItem,
  type TradeMemberOption,
  type TradesLedgerFilters,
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

/** Whether the caller has any trade at all; a failure counts as yes, so nobody is told they have none. */
export async function viewerHasTrades(): Promise<boolean> {
  const [user, authOptions] = await Promise.all([
    getServerAuthUser(),
    getServerAuthRequestOptions()
  ]);
  const result = await tradesService.listTrades(user, 1, authOptions);
  return result.status !== TradeFetchStatus.OK || result.trades.length > 0;
}

export type TradesLedgerLoadResult =
  | {
      status: TradeFetchStatus.OK;
      trades: TradeListItem[];
      members: TradeMemberOption[];
      showTraderColumn: boolean;
      pagination?: PaginationMeta;
      // Keeps the other pages at the moment this one was read
      snapshotAt: string;
    }
  | { status: TradeFetchStatus.UNAUTHORIZED }
  | { status: TradeFetchStatus.ERROR; message: string; statusCode?: number };

// Fetches recent trades plus optional downline directory for F0/F1 agency attribution
export async function fetchTradesLedgerContext(
  limit: number = TRADE_CONSTANTS.DEFAULT_PAGE_SIZE,
  page: number = 1,
  filters: TradesLedgerFilters = DEFAULT_FILTERS,
  asOf?: string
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
      ...toTradeListQuery(filters, asOf),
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
    pagination: tradesResult.pagination,
    snapshotAt: asOf ?? snapshotTime(trades, new Date())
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
