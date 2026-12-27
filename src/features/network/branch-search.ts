import { matchesAny, normalizeQuery } from './tree';
import type { BranchTrader } from './types';

// A shorter list is read faster than it is searched
const MIN_TRADERS_TO_SEARCH = 8;

export const isSearchable = (traders: BranchTrader[]): boolean =>
  traders.length >= MIN_TRADERS_TO_SEARCH;

/** Matches name, email or account. Everybody while there is no search box to clear a query with. */
export function findTraders(traders: BranchTrader[], query: string): BranchTrader[] {
  const needle = normalizeQuery(query);
  if (!needle || !isSearchable(traders)) return traders;
  return traders.filter(({ name, email, account }) => matchesAny([name, email, account], needle));
}
