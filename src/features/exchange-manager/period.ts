import { PeriodEnum, type Period } from './types';

const MONTHS_PER_QUARTER = 3;

// Start of the current calendar day/month/quarter/year in local time
export function periodStart(period: Period, now: Date = new Date()): Date {
  const year = now.getFullYear();
  const month = now.getMonth();
  const starts: Record<PeriodEnum, () => Date> = {
    [PeriodEnum.DAY]: () => new Date(year, month, now.getDate()),
    [PeriodEnum.MONTH]: () => new Date(year, month, 1),
    [PeriodEnum.QUARTER]: () =>
      new Date(year, Math.floor(month / MONTHS_PER_QUARTER) * MONTHS_PER_QUARTER, 1),
    [PeriodEnum.YEAR]: () => new Date(year, 0, 1)
  };
  return (starts[period as PeriodEnum] ?? starts[PeriodEnum.DAY])();
}

export function isInPeriod(date: Date, period: Period, now: Date = new Date()): boolean {
  return date >= periodStart(period, now) && date <= now;
}
