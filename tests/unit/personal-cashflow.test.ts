import { afterEach, describe, expect, it, mock } from 'bun:test';
import { CashflowPeriod, PersonalNoteKind } from '@/features/cashflow-agent/enums';
import { resolvePersonalNote } from '@/features/cashflow-agent/personal-note';
import { cashflowAgentService } from '@/features/cashflow-agent/service';

const NOW = Date.parse('2026-12-26T12:00:00Z');
const traded = (iso: string) => ({ count: 1, latestAt: new Date(iso) });

describe('the one note of a trader', () => {
  it.each([
    ['never traded', { count: 0, latestAt: null }, 50, PersonalNoteKind.NO_TRADES],
    ['idle for a week', traded('2026-12-19T12:00:00Z'), 50, PersonalNoteKind.IDLE],
    ['almost a week', traded('2026-12-19T12:00:01Z'), null, null],
    ['growing', traded('2026-12-25T00:00:00Z'), 20, PersonalNoteKind.UP],
    ['shrinking', traded('2026-12-25T00:00:00Z'), -35, PersonalNoteKind.DOWN],
    ['ordinary change', traded('2026-12-25T00:00:00Z'), 19.9, null],
    ['unreadable trades', null, -35, PersonalNoteKind.DOWN],
    ['nothing known', null, null, null]
  ])('%s', (_name, activity, momentumPct, expected) => {
    expect(resolvePersonalNote({ activity, momentumPct, now: NOW })).toBe(expected);
  });
});

const page = (total: number, closeTime?: string) =>
  Response.json({
    success: true,
    data: closeTime ? [{ ticket: '1', symbol: 'XAUUSD', type: 'TRADE', closeTime }] : [],
    pagination: { page: 1, page_size: 1, total_items: total, total_pages: total }
  });

describe('trade activity', () => {
  const originalFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  const load = async (respond: (params: URLSearchParams) => Response) => {
    const calls: URLSearchParams[] = [];
    globalThis.fetch = mock(async (url: string | URL | Request) => {
      const params = new URL(url.toString(), 'http://localhost').searchParams;
      calls.push(params);
      return respond(params);
    }) as unknown as typeof fetch;
    const activity = await cashflowAgentService.getTradeActivity({
      tenantId: 't1',
      tenantUserId: 'u1',
      period: CashflowPeriod.SEVEN_DAYS
    });
    return { activity, calls };
  };
  it('counts the trades of the period, without clawbacks', async () => {
    const { activity, calls } = await load(() => page(12, '2026-12-25T00:00:00Z'));
    expect(activity).toEqual({ count: 12, latestAt: new Date('2026-12-25T00:00:00Z') });
    expect(calls).toHaveLength(1);
    expect(calls[0].get('type')).toBe('TRADE');
  });

  it('looks further back when the period is empty', async () => {
    const { activity } = await load((params) =>
      params.has('from') ? page(0) : page(40, '2026-11-02T00:00:00Z')
    );
    expect(activity).toEqual({ count: 0, latestAt: new Date('2026-11-02T00:00:00Z') });
  });

  it('is unknown, not zero, when the trades cannot be read', async () => {
    const { activity } = await load(() => new Response('{}', { status: 500 }));
    expect(activity).toBeNull();
  });
});
