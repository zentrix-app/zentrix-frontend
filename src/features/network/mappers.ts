import {
  AGENT_EMAIL_DOMAIN,
  FALLBACK_INITIALS,
  ISO_DATE_LENGTH,
  SHORT_EMAIL_ID_LENGTH
} from './constants';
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

export function toIsoDate(value: string): string {
  return value.slice(0, ISO_DATE_LENGTH);
}

export function shortEmailId(id: string): string {
  return id.slice(0, SHORT_EMAIL_ID_LENGTH);
}

export function agentEmailFallback(id: string): string {
  return `${shortEmailId(id)}@${AGENT_EMAIL_DOMAIN}`;
}

/** A missing or zero-ish rate keeps the fallback; anything else is coerced to a number. */
export function toRate<F extends number | null>(
  value: string | number | null | undefined,
  fallback: F
): number | F {
  return value ? Number(value) : fallback;
}

export function mapHistoryEntry(item: AgreementHistoryItemDto): R1HistoryEntry {
  return {
    rate: Number(item.rate),
    from: toIsoDate(item.effective_from || item.created_at || ''),
    to: item.effective_to ? toIsoDate(item.effective_to) : null
  };
}

/** Falls back to the active deal dated from `since`; no deal yet means no entry. */
export function withActiveDealFallback(
  entries: R1HistoryEntry[],
  rate: number | null,
  since: string
): R1HistoryEntry[] {
  if (entries.length > 0 || rate === null) return entries;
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
