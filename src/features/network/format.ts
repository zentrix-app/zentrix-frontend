import { ROUTES } from '@/config/routes';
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

// At most two decimals (user-spec §3, §7); more is rejected, not rounded
const RATE_INPUT = /^\s*\d+([.,]\d{1,2})?\s*$/;

// Parses an R1/R2 input; null when not a valid 0–100 percentage
export function parseRate(input: string): number | null {
  if (!RATE_INPUT.test(input)) return null;
  const value = Number(input.trim().replace(',', '.'));
  if (!Number.isFinite(value) || value < 0 || value > 100) return null;
  return value;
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

export function buildTraderTradesHref(traderId: string): string {
  const params = new URLSearchParams({ traderId });
  return `${ROUTES.DASHBOARD.TRADES}?${params.toString()}`;
}

export function buildAgentTradesHref(agentId: string): string {
  const params = new URLSearchParams({ agentId });
  return `${ROUTES.DASHBOARD.TRADES}?${params.toString()}`;
}
