const cache = new Map<number, Intl.NumberFormat>();

// Portal numbers always use en-US grouping: 4,812.36
export function formatAmount(value: number | string | null | undefined, digits = 2): string {
  if (value === null || value === undefined || value === '') return '0.00';
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return '0.00';
  let fmt = cache.get(digits);
  if (!fmt) {
    fmt = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    });
    cache.set(digits, fmt);
  }
  return fmt.format(num);
}

// Signed amount with a true minus sign: +30.00 / −60.00
export function formatSigned(value: number | string | null | undefined, digits = 2): string {
  if (value === null || value === undefined || value === '') return '0.00';
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return '0.00';
  const abs = formatAmount(Math.abs(num), digits);
  if (num > 0) return `+${abs}`;
  if (num < 0) return `−${abs}`;
  return abs;
}

export function formatPercent(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '0%';
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return '0%';
  // Up to 2 decimals without trailing zeros: 70%, 72.5%, 33.25%
  return `${Number(num.toFixed(2))}%`;
}

const ZERO_PERCENT = '0%';
const PLUS_SIGN = '+';
const ASCII_MINUS = '-';
const TRUE_MINUS = '\u2212';

// Signed percent: +12.4% / −12.4%. The sign is decided after rounding, so zero stays unsigned.
export function formatSignedPercent(value: number | string | null | undefined): string {
  const percent = formatPercent(value);
  if (percent === ZERO_PERCENT) return percent;
  if (percent.startsWith(ASCII_MINUS)) return `${TRUE_MINUS}${percent.slice(ASCII_MINUS.length)}`;
  return `${PLUS_SIGN}${percent}`;
}
