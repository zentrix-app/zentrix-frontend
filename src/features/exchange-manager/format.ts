import { formatAmount } from '@/lib/format-number';
import { formatCurrency } from '@/lib/utils';

export const EMPTY_VALUE = '—';
const CENTS_DIGITS = 2;
// The ledger keeps six decimals, so a rebate below one cent still shows
const LEDGER_DIGITS = 6;
const ONE_CENT = 0.01;

/** null means unknown; a missing figure never becomes 0. */
export function toNumberOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatLots(value: number | null): string {
  return value === null ? EMPTY_VALUE : formatAmount(value);
}

export function formatRebate(value: number | null): string {
  if (value === null) return EMPTY_VALUE;
  const isTiny = value !== 0 && Math.abs(value) < ONE_CENT;
  return formatCurrency(value, { maximumFractionDigits: isTiny ? LEDGER_DIGITS : CENTS_DIGITS });
}
