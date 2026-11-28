import { categoryOfEntryType } from './mappers';
import { LedgerFilter, type LedgerEntry } from './types';

export type LedgerItem =
  | { kind: 'row'; entry: LedgerEntry }
  | { kind: 'gap'; id: string; entries: LedgerEntry[]; total: number };

export type LedgerGapItem = Extract<LedgerItem, { kind: 'gap' }>;

export const LEDGER_FILTER_OPTIONS: readonly LedgerFilter[] = Object.values(LedgerFilter);

const CENTS_FACTOR = 100;

function matchesFilter(entry: LedgerEntry, filter: LedgerFilter): boolean {
  return filter === LedgerFilter.ALL || (categoryOfEntryType(entry.type) as string) === filter;
}

// Consecutive hidden rows collapse into one gap so running balances still add up
export function groupLedger(entries: LedgerEntry[], filter: LedgerFilter): LedgerItem[] {
  const items: LedgerItem[] = [];
  for (const entry of entries) {
    if (matchesFilter(entry, filter)) {
      items.push({ kind: 'row', entry });
      continue;
    }
    const last = items[items.length - 1];
    if (last?.kind === 'gap') {
      last.entries.push(entry);
      last.total = Math.round((last.total + entry.availableChange) * CENTS_FACTOR) / CENTS_FACTOR;
    } else {
      items.push({ kind: 'gap', id: entry.id, entries: [entry], total: entry.availableChange });
    }
  }
  return items;
}

export function changeClass(value: number): string {
  if (value > 0) return 'text-z-up-text';
  if (value < 0) return 'text-z-down-text';
  return 'text-z-muted';
}
