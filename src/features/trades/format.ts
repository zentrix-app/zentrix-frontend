import { formatAmount } from '@/lib/format-number';

const TRADE_TIME_ZONE = 'Asia/Ho_Chi_Minh';

const dateParts = new Intl.DateTimeFormat('en-GB', {
  timeZone: TRADE_TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23'
});

// 07/11/2026 09:00, or 07/11 09:00 without the year
export function formatTradeDateTime(iso: string, withYear = true): string {
  const parts = Object.fromEntries(
    dateParts.formatToParts(new Date(iso)).map((p) => [p.type, p.value])
  );
  const date = withYear
    ? `${parts.day}/${parts.month}/${parts.year}`
    : `${parts.day}/${parts.month}`;
  return `${date} ${parts.hour}:${parts.minute}`;
}

// Whole numbers without decimals (1,000), otherwise 2 decimals
export function formatCompactAmount(value: number): string {
  return formatAmount(value, Number.isInteger(value) ? 0 : 2);
}
