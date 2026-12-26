import { ROUTES } from '@/config/routes';
import { TRADE_QUERY_KEYS } from './constants';
import { TradeDateRange } from './types';

/**
 * Ledger link from another page. It covers all time: those pages count more days than the ledger
 * shows by default, and a clawback keeps the close time of its trade.
 */
export function tradesHref(params: Record<string, string> = {}): string {
  const query = new URLSearchParams(params);
  if (!query.has(TRADE_QUERY_KEYS.RANGE)) query.set(TRADE_QUERY_KEYS.RANGE, TradeDateRange.ALL);
  return `${ROUTES.DASHBOARD.TRADES}?${query}`;
}

/** The same rule for a link the backend built; links to other pages are left alone. */
export function withAllTime(href: string): string {
  const [path, query] = href.split('?');
  return path === ROUTES.DASHBOARD.TRADES
    ? tradesHref(Object.fromEntries(new URLSearchParams(query)))
    : href;
}
