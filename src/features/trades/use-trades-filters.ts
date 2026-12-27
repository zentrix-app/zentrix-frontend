'use client';

import { useTransition } from 'react';
import { createParser, debounce, parseAsInteger, parseAsString, useQueryStates } from 'nuqs';
import { TRADE_PAGE_SIZES, TRADE_QUERY_KEYS } from './constants';
import { DEFAULT_DATE_RANGE, parseDateRange } from './date-range';
import { DEFAULT_FILTERS } from './ledger';
import { parseAsOf, parsePageSize, parseTypeFilter } from './ledger-url';
import { TradeTypeFilterEnum, type TradeDateRange, type TradesLedgerFilters } from './types';

const SEARCH_DEBOUNCE_MS = 400;

const text = parseAsString.withDefault('');

const FILTER_PARSERS = {
  traderId: text,
  agentId: text,
  account: text,
  query: text,
  type: createParser<TradeTypeFilterEnum>({
    parse: parseTypeFilter,
    serialize: String
  }).withDefault(DEFAULT_FILTERS.type),
  range: createParser<TradeDateRange>({
    parse: parseDateRange,
    serialize: String
  }).withDefault(DEFAULT_DATE_RANGE),
  from: text,
  to: text,
  page: parseAsInteger,
  size: createParser<number>({ parse: parsePageSize, serialize: String }).withDefault(
    TRADE_PAGE_SIZES[0]
  ),
  asOf: createParser<string>({ parse: parseAsOf, serialize: String })
};

const URL_KEYS = {
  traderId: TRADE_QUERY_KEYS.TRADER_ID,
  agentId: TRADE_QUERY_KEYS.AGENT_ID,
  account: TRADE_QUERY_KEYS.ACCOUNT,
  query: TRADE_QUERY_KEYS.QUERY,
  type: TRADE_QUERY_KEYS.TYPE,
  range: TRADE_QUERY_KEYS.RANGE,
  from: TRADE_QUERY_KEYS.FROM,
  to: TRADE_QUERY_KEYS.TO,
  page: TRADE_QUERY_KEYS.PAGE,
  size: TRADE_QUERY_KEYS.SIZE,
  asOf: TRADE_QUERY_KEYS.AS_OF
};

// Other rows start from the latest first page
const LATEST = { page: null, asOf: null };

/** Ledger filters kept in the URL; a change reloads the first page from the server. */
export function useTradesFilters() {
  const [isLoading, startTransition] = useTransition();
  const [{ page, size, asOf, ...filters }, setParams] = useQueryStates(FILTER_PARSERS, {
    urlKeys: URL_KEYS,
    shallow: false,
    startTransition
  });

  const changeFilters = (patch: Partial<TradesLedgerFilters>) => {
    if (!patch.query) return void setParams({ ...patch, ...LATEST });
    // nuqs debounces each key on its own, so leave the old page before the new text is sent
    if (page !== null || asOf !== null) void setParams(LATEST);
    // The field updates at once and the server after a pause in typing
    void setParams(patch, { limitUrlUpdates: debounce(SEARCH_DEBOUNCE_MS) });
  };

  return {
    filters,
    size,
    asOf: asOf ?? undefined,
    isLoading,
    changeFilters,
    changeSize: (next: number) => void setParams({ size: next, ...LATEST }),
    // The tab is where the member is and rows per page a preference: neither is a filter
    resetFilters: () => void setParams({ ...DEFAULT_FILTERS, type: filters.type, ...LATEST })
  };
}
