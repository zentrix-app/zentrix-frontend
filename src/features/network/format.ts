import { formatAmount, formatPercent } from '@/lib/format-number';

// yyyy-mm-dd → dd/mm/yyyy (or dd/mm without the year)
export function formatDay(iso: string, withYear = true): string {
  const [y, m, d] = iso.split('-');
  return withYear ? `${d}/${m}/${y}` : `${d}/${m}`;
}

export function formatR1(rate: number | null): string {
  return rate === null ? '—' : formatPercent(rate);
}

// Whole numbers without decimals, otherwise two: 275 / 722.50
export function formatShare(value: number): string {
  return formatAmount(value, Number.isInteger(value) ? 0 : 2);
}

export function formatShareDelta(value: number): string {
  const abs = formatShare(Math.abs(value));
  if (value > 0) return `+${abs}`;
  if (value < 0) return `−${abs}`;
  return abs;
}

// Parses the R1 input; null when not a valid 0–100 percentage
export function parseRate(input: string): number | null {
  const value = Number(input.trim().replace(',', '.'));
  if (input.trim() === '' || !Number.isFinite(value) || value < 0 || value > 100) return null;
  return Math.round(value * 100) / 100;
}

// Deal rate with up to two decimals: 40% / 72.5% / 33.25%
export function formatRate(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '0%';
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return '0%';
  return `${Number(num.toFixed(2))}%`;
}

// Lowercase without Vietnamese diacritics, for name search
export function foldText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}
