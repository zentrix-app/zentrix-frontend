import { matchesLedgerFilter } from './ledger-mappers';
import { LedgerFilter, type LedgerEntry } from './ledger-types';

export type LedgerItem =
  | { kind: 'row'; entry: LedgerEntry }
  | { kind: 'gap'; id: string; entries: LedgerEntry[] };

export type LedgerGapItem = Extract<LedgerItem, { kind: 'gap' }>;

export const LEDGER_FILTER_OPTIONS: readonly LedgerFilter[] = Object.values(LedgerFilter);

// Consecutive hidden rows collapse into one gap, which explains a jump in the running balances
export function groupLedger(entries: LedgerEntry[], filter: LedgerFilter): LedgerItem[] {
  const items: LedgerItem[] = [];
  for (const entry of entries) {
    if (matchesLedgerFilter(entry, filter)) {
      items.push({ kind: 'row', entry });
      continue;
    }
    const last = items[items.length - 1];
    if (last?.kind === 'gap') last.entries.push(entry);
    else items.push({ kind: 'gap', id: entry.id, entries: [entry] });
  }
  return items;
}

export function changeClass(value: number): string {
  if (value > 0) return 'text-z-up-text';
  if (value < 0) return 'text-z-down-text';
  return 'text-z-muted';
}
