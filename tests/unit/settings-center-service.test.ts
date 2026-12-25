import { afterEach, describe, expect, it, mock } from 'bun:test';
import { ClawbackReason } from '@/config/constants';
import { groupLedger } from '@/features/settings-center/ledger';
import { settingsCenterService } from '@/features/settings-center/service';
import { LedgerEntryType, LedgerFilter } from '@/features/settings-center/types';

const row = (over: Record<string, unknown>) => ({
  id: 'l-1',
  type: 'COMMISSION',
  amount: '0.3',
  available_before: '10',
  available_after: '10',
  pending_before: '0',
  pending_after: '0',
  held_before: '0.1',
  held_after: '0.4',
  reference_type: 'COMMISSION_TRANSACTION',
  ref: 'T/1',
  reason: '',
  created_at: '2026-12-24T02:00:00Z',
  ...over
});

const RELEASE = row({
  id: 'l-2',
  type: 'COMMISSION_RELEASE',
  available_after: '10.4',
  held_before: '0.4',
  held_after: '0',
  reference_type: 'SETTLEMENT',
  ref: ''
});
const CLAWBACK = row({
  id: 'l-3',
  type: 'CLAWBACK',
  available_before: '5',
  available_after: '-15',
  held_after: '0.1',
  reason: 'FRAUD'
});
const ADJUSTMENT = row({
  id: 'l-4',
  type: 'ADJUSTMENT',
  reference_type: 'ADMIN',
  ref: '',
  reason: 'Bù phí'
});

const origFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = origFetch;
});

async function load(rows: unknown) {
  globalThis.fetch = mock(async () =>
    Response.json({ success: true, data: rows, pagination: { page: 1, total_pages: 1 } })
  ) as unknown as typeof fetch;
  return (await settingsCenterService.getLedger(1)).data;
}

describe('member ledger', () => {
  it('shows new commission as a held change, without binary rounding', async () => {
    const [entry] = await load([row({})]);
    expect(entry).toMatchObject({
      type: LedgerEntryType.INCOME,
      reference: '#T/1',
      href: '/dashboard/trades/T%2F1',
      held: { change: 0.3, after: 0.4 },
      available: { change: 0, after: 10 }
    });
  });

  it('moves a release from held to available and keeps a clawback below zero', async () => {
    const [release, clawback] = await load([RELEASE, CLAWBACK]);
    expect(release).toMatchObject({
      type: LedgerEntryType.RELEASE,
      reference: '',
      held: { change: -0.4, after: 0 },
      available: { change: 0.4, after: 10.4 }
    });
    expect(clawback).toMatchObject({
      clawbackReason: ClawbackReason.FRAUD,
      note: '',
      available: { change: -20, after: -15 }
    });
  });

  it('keeps the reason of an adjustment as typed', async () => {
    const [entry] = await load([ADJUSTMENT]);
    expect(entry).toMatchObject({ clawbackReason: null, note: 'Bù phí' });
  });

  it('collapses rows outside the filter into one gap', async () => {
    const entries = await load([CLAWBACK, ADJUSTMENT, RELEASE]);
    const items = groupLedger(entries, LedgerFilter.INCOME);
    expect(
      items.map((item) => (item.kind === 'gap' ? item.entries.length : item.entry.id))
    ).toEqual([2, 'l-2']);
  });

  it('reads a Go null slice as an empty ledger', async () => {
    expect(await load(null)).toEqual([]);
  });
});
