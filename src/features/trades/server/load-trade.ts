import { notFound, redirect } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { networkService } from '@/features/network/service';
import { getServerAuthRequestOptions } from '@/lib/services/server-auth';
import type { PaginationMeta } from '@/lib/services/service-types';
import { tierOfPersona } from '@/lib/view-persona';
import { getServerAuthUser, getViewPersona } from '@/lib/view-persona.server';
import { TRADE_CONSTANTS } from '../constants';
import { buildMemberDirectory, enrichTradesWithMembers } from '../ledger';
import { tradesService } from '../service';
import {
  TradeFetchStatus,
  type TradeFetchResult,
  type TradeListItem,
  type TradeMemberOption,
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
  | { status: TradeFetchStatus.ERROR; message: string };

// Fetches recent trades plus optional downline directory for F0/F1 agency attribution
export async function fetchTradesLedgerContext(
  limit: number = TRADE_CONSTANTS.DEFAULT_PAGE_SIZE,
  page: number = 1
): Promise<TradesLedgerLoadResult> {
  const [persona, user, authOptions] = await Promise.all([
    getViewPersona(),
    getServerAuthUser(),
    getServerAuthRequestOptions()
  ]);

  const showTraderColumn = tierOfPersona(persona) !== 'F2';
  const canLoadTree = showTraderColumn && Boolean(user?.tenantId && user?.tenantUserId);

  const [tradesResult, tree] = await Promise.all([
    tradesService.listTrades(user, limit, authOptions, { page, pageSize: limit }),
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

export function redirectToSignIn(returnPath: string): never {
  redirect(`${ROUTES.AUTH.SIGN_IN}?redirect_url=${encodeURIComponent(returnPath)}`);
}

// Turns non-OK results into Next control flow: 404 page, sign-in redirect or error boundary
export function unwrapTradeResult(result: TradeFetchResult, returnPath: string): TradeView {
  if (result.status === TradeFetchStatus.OK) return result.trade;
  if (result.status === TradeFetchStatus.NOT_FOUND) notFound();
  if (result.status === TradeFetchStatus.UNAUTHORIZED) redirectToSignIn(returnPath);
  throw new Error(result.message);
}
