import { SUPPORT_QUERY_KEYS } from '@/config/routes';
import { SUPPORT_CATEGORIES, SUPPORT_MAX_LENGTH } from './constants';
import type { TicketWire } from './schema';
import { SupportCategory, type NewSupportTicket, type SupportTicket } from './types';

export function toSupportTicket(wire: TicketWire): SupportTicket {
  return {
    id: wire.id,
    category: wire.category,
    subject: wire.subject,
    status: wire.status,
    reference: wire.reference ?? '',
    createdAt: wire.created_at,
    updatedAt: wire.updated_at,
    messages: (wire.messages ?? []).map((message) => ({
      id: message.id,
      from: message.from,
      authorName: message.author_name ?? '',
      body: message.body,
      createdAt: message.created_at
    }))
  };
}

type SearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined): string =>
  (Array.isArray(value) ? value[0] : value)?.trim() ?? '';

/** The form a withdrawal or trade link opens; null when the page was opened without one. */
export function parseTicketPrefill(
  params: SearchParams
): Pick<NewSupportTicket, 'category' | 'reference'> | null {
  const category = SUPPORT_CATEGORIES.find(
    (value) => value === first(params[SUPPORT_QUERY_KEYS.CATEGORY])
  );
  const reference = first(params[SUPPORT_QUERY_KEYS.REFERENCE]).slice(
    0,
    SUPPORT_MAX_LENGTH.reference
  );
  if (!category && !reference) return null;
  return { category: category ?? SupportCategory.OTHER, reference };
}
