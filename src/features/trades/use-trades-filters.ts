'use client';

import { useTransition } from 'react';
import { createParser, debounce, parseAsInteger, parseAsString, useQueryStates } from 'nuqs';
import { TRADE_QUERY_KEYS } from './constants';
import { parseTypeFilter } from './ledger';
import { TradeTypeFilterEnum, type TradesLedgerFilters } from './types';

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
  }).withDefault(TradeTypeFilterEnum.TRADE),
  page: parseAsInteger
};

const URL_KEYS = {
  traderId: TRADE_QUERY_KEYS.TRADER_ID,
  agentId: TRADE_QUERY_KEYS.AGENT_ID,
  account: TRADE_QUERY_KEYS.ACCOUNT,
  query: TRADE_QUERY_KEYS.QUERY,
  type: TRADE_QUERY_KEYS.TYPE,
  page: TRADE_QUERY_KEYS.PAGE
};

/** Ledger filters kept in the URL; a change reloads the first page from the server. */
export function useTradesFilters() {
  const [isLoading, startTransition] = useTransition();
  const [{ page, ...filters }, setParams] = useQueryStates(FILTER_PARSERS, {
    urlKeys: URL_KEYS,
    shallow: false,
    startTransition
  });

  const changeFilters = (patch: Partial<TradesLedgerFilters>) => {
    if (!patch.query) return void setParams({ ...patch, page: null });
    // nuqs debounces each key on its own, so leave the old page before the new text is sent
    if (page !== null) void setParams({ page: null });
    // The field updates at once and the server after a pause in typing
    void setParams(patch, { limitUrlUpdates: debounce(SEARCH_DEBOUNCE_MS) });
  };

  // The tab stays: it is where the member is, not a filter
  const resetFilters = () =>
    void setParams({ traderId: null, agentId: null, account: null, query: null, page: null });

  return { filters, isLoading, changeFilters, resetFilters };
}
