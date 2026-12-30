import { dayKeyOf } from '@/features/trades/date-range';
import { FALLBACK_INITIALS, MISSING_VALUE, NETWORK_TIME_ZONE, NEW_MEMBER_DAYS } from './constants';
import type { AgreementHistoryItemDto } from './schema';
import type { R1HistoryEntry } from './types';

export function getInitials(name: string | null | undefined): string {
  if (!name) return FALLBACK_INITIALS;
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function getShortName(name: string): string {
  if (!name) return '';
  const parts = name.trim().split(/\s+/);
  return parts[parts.length - 1];
}

/** The Vietnam day of an API time; empty when there is none. */
export function toIsoDate(value: string): string {
  const time = parseTime(value);
  return time === null ? '' : dayKeyOf(new Date(time));
}

/** API value or '—'; never a synthesized email or account number. */
export function orMissing(value: string | null | undefined): string {
  return value || MISSING_VALUE;
}

type LooseNumber = string | number | null | undefined;

/** Null when the API sent no usable number; a real zero stays zero. */
export function toMetric(value: LooseNumber): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

/** Null as soon as one part is unknown: a partial sum would pass for the total. */
export function sumMetrics(values: Array<number | null>): number | null {
  let sum = 0;
  for (const value of values) {
    if (value === null) return null;
    sum += value;
  }
  return sum;
}

/** Highest first, unknown last. */
export function byLotsDesc(a: { lots: number | null }, b: { lots: number | null }): number {
  return (b.lots ?? -1) - (a.lots ?? -1);
}

const MS_PER_DAY = 86_400_000;
const monthFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: NETWORK_TIME_ZONE,
  year: 'numeric',
  month: '2-digit'
});

function parseTime(iso: string | null | undefined): number | null {
  const time = Date.parse(iso ?? '');
  return Number.isNaN(time) ? null : time;
}

export function isRecent(iso: string | null | undefined, now: string): boolean {
  const time = parseTime(iso);
  return time !== null && Date.parse(now) - time < NEW_MEMBER_DAYS * MS_PER_DAY;
}

export function isSameMonth(iso: string | null | undefined, now: string): boolean {
  const time = parseTime(iso);
  return time !== null && monthFormat.format(time) === monthFormat.format(Date.parse(now));
}

/** A missing rate keeps the fallback; 0% is a real deal. */
export function toRate<F extends number | null>(value: LooseNumber, fallback: F): number | F {
  return toMetric(value) ?? fallback;
}

export function mapHistoryEntry(item: AgreementHistoryItemDto): R1HistoryEntry {
  return {
    rate: Number(item.rate),
    from: toIsoDate(item.effective_from || item.created_at || ''),
    to: item.effective_to ? toIsoDate(item.effective_to) : null
  };
}

/** Falls back to the active deal; without a rate or a real start date there is no entry. */
export function withActiveDealFallback(
  entries: R1HistoryEntry[],
  rate: number | null,
  since: string | null | undefined
): R1HistoryEntry[] {
  if (entries.length > 0 || rate === null || !since) return entries;
  return [{ rate, from: toIsoDate(since), to: null }];
}

export function groupHistoryByChild(
  history: AgreementHistoryItemDto[]
): Map<string, AgreementHistoryItemDto[]> {
  const byChild = new Map<string, AgreementHistoryItemDto[]>();
  for (const item of history) {
    if (!item.child_tenant_user_id) continue;
    const bucket = byChild.get(item.child_tenant_user_id) ?? [];
    bucket.push(item);
    byChild.set(item.child_tenant_user_id, bucket);
  }
  return byChild;
}
