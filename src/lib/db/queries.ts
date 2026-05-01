import type { TimeRange } from '@/lib/types/domain';

/**
 * Parse YYYYMM format string/number to month integer
 */
export function parseMonth(value: string | number | null): number | null {
  if (value === null || value === undefined) return null;
  const num = typeof value === 'string' ? parseInt(value, 10) : value;
  if (isNaN(num) || num < 202401 || num > 209912) return null;
  return num;
}

/**
 * Get default time range: last 3 months
 */
export function getDefaultTimeRange(): TimeRange {
  const now = new Date();
  const toMonth = parseInt(
    `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`,
    10
  );
  const fromDate = new Date(now.getFullYear(), now.getMonth() - 3, 1);
  const fromMonth = parseInt(
    `${fromDate.getFullYear()}${String(fromDate.getMonth() + 1).padStart(2, '0')}`,
    10
  );
  return { fromMonth, toMonth };
}

/**
 * Validate month bounds are reasonable
 */
export function isValidMonthRange(from: number, to: number): boolean {
  return from >= 202401 && to >= from && to <= 209912;
}