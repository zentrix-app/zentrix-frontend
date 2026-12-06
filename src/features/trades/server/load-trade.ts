import { notFound, redirect } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { getServerAuthRequestOptions } from '@/lib/services/server-auth';
import { getServerAuthUser, getViewPersona } from '@/lib/view-persona.server';
import { TRADE_CONSTANTS } from '../constants';
import { tradesService } from '../service';
import {
  TradeFetchStatus,
  type TradeFetchResult,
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
