const cache = new Map<number, Intl.NumberFormat>();

// Portal numbers always use en-US grouping: 4,812.36
export function formatAmount(value: number, digits = 2): string {
  let fmt = cache.get(digits);
  if (!fmt) {
    fmt = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    });
    cache.set(digits, fmt);
  }
  return fmt.format(value);
}

// Signed amount with a true minus sign: +30.00 / −60.00
export function formatSigned(value: number, digits = 2): string {
  const abs = formatAmount(Math.abs(value), digits);
  if (value > 0) return `+${abs}`;
  if (value < 0) return `−${abs}`;
  return abs;
}

export function formatPercent(value: number): string {
  // Up to 2 decimals without trailing zeros: 70%, 72.5%, 33.25%
  return `${Number(value.toFixed(2))}%`;
}
