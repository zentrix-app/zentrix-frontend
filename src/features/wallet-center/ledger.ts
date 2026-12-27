import { matchesLedgerFilter } from './ledger-mappers';
import { LedgerBucket, LedgerFilter, type LedgerAmount, type LedgerEntry } from './ledger-types';

export type LedgerItem =
  | { kind: 'row'; entry: LedgerEntry }
  | { kind: 'gap'; id: string; entries: LedgerEntry[] };

export type LedgerGapItem = Extract<LedgerItem, { kind: 'gap' }>;

export const LEDGER_FILTER_OPTIONS: readonly LedgerFilter[] = Object.values(LedgerFilter);

/**
 * What an entry did to the member's money. A move between two balances counts once, where the
 * available balance feels it; a recall can take from both.
 */
export function ledgerAmounts({ held, available, processing }: LedgerEntry): LedgerAmount[] {
  const amounts = [
    { bucket: LedgerBucket.AVAILABLE, value: available.change },
    { bucket: LedgerBucket.HELD, value: held.change }
  ].filter(({ value }) => value !== 0);
  const [first] = amounts;
  if (!first) return [{ bucket: LedgerBucket.PROCESSING, value: processing.change }];
  return amounts.filter(({ value }) => value > 0 === first.value > 0);
}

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
