import { MONTHS_PER_QUARTER } from './constants';
import { Period } from './types';

// Start of the current calendar day/month/quarter/year in local time
export function periodStart(period: Period, now: Date = new Date()): Date {
  const year = now.getFullYear();
  const month = now.getMonth();
  const starts: Record<Period, () => Date> = {
    [Period.DAY]: () => new Date(year, month, now.getDate()),
    [Period.MONTH]: () => new Date(year, month, 1),
    [Period.QUARTER]: () =>
      new Date(year, Math.floor(month / MONTHS_PER_QUARTER) * MONTHS_PER_QUARTER, 1),
    [Period.YEAR]: () => new Date(year, 0, 1)
  };
  return (starts[period] ?? starts[Period.DAY])();
}

export function isInPeriod(date: Date, period: Period, now: Date = new Date()): boolean {
  return date >= periodStart(period, now) && date <= now;
}
