import { parseAsString, parseAsInteger, useQueryStates } from 'nuqs';

export const exchangeSearchParams = {
  exchange: parseAsString.withDefault(''),
  node: parseAsString.withDefault(''),
  period: parseAsString.withDefault('day'),
  page: parseAsInteger.withDefault(1),
  search: parseAsString.withDefault('')
};

export function useExchangeParams() {
  return useQueryStates(exchangeSearchParams, {
    history: 'push',
    shallow: true
  });
}
