import { formatAmount } from '@/lib/format-number';

// Whole numbers without decimals (1,000), otherwise 2 decimals
export function formatCompactAmount(value: number): string {
  return formatAmount(value, Number.isInteger(value) ? 0 : 2);
}
