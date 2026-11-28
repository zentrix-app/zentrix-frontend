import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test';
import { ClawbackReason } from '@/config/constants';
import { tradesService } from '@/features/trades/service';
import { ACTIVE_TENANT } from '@/config/tenant';

const recipientDto = (overrides: Record<string, unknown> = {}) => ({
  id: 'r-1',
  name: 'Nguyen Van A',
  shortName: 'Van A',
  initials: 'NA',
  avatarTone: 2,
  level: 'F0',
  role: 'self',
  sharePercent: '30',
  original: '120.5',
  clawback: 0,
  ...overrides
});

const baseDto = {
  ticket: '88812345',
  symbol: 'XAUUSD',
  volume: '1.5',
  mt5Account: 'MT5-111',
  broker: 'Acme Broker',
  brokerUrl: 'https://broker.example',
  currency: 'EUR',
  status: 'partialClawback',
  closedAt: '2026-11-07T02:00:00Z',
  statementAt: '2026-11-07T03:00:00Z',
  clawback: {
    ratePercent: '25',
    amount: '10',
    reason: 'scalping',
    reference: 'CB-1',
    at: '2026-11-08T00:00:00Z'
  }
};

describe('TradesService.getTrade characterization', () => {
  const origFetch = globalThis.fetch;
  let payload: unknown;
  let status = 200;
  let lastUrl = '';

  beforeEach(() => {
    status = 200;
    globalThis.fetch = mock(async (url: string | URL | Request) => {
      lastUrl = url.toString();
      return new Response(JSON.stringify({ success: true, data: payload }), {
        status,
        headers: { 'Content-Type': 'application/json' }
      });
    }) as unknown as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = origFetch;
  });

  it('maps an exchange-scope trade with numeric coercion and recipients', async () => {
    payload = {
      ...baseDto,
      scope: 'exchange',
      commission: '200',
      splitRates: { r1: 65, r2: '35' },
      recipients: [recipientDto(), recipientDto({ id: 'r-2', role: 'trader', sharePercent: 70 })]
    };

    const trade = await tradesService.getTrade('88812345', 'f0', 'tenant-1', 'user-1');

    expect(lastUrl).toContain('/trades/tenant-1/user-1/88812345');
    expect(trade).toEqual({
      ticket: '88812345',
      symbol: 'XAUUSD',
      volume: 1.5,
      mt5Account: 'MT5-111',
      broker: 'Acme Broker',
      brokerUrl: 'https://broker.example',
      currency: 'EUR',
      status: 'partialClawback',
      closedAt: '2026-11-07T02:00:00Z',
      statementAt: '2026-11-07T03:00:00Z',
      clawback: {
        ratePercent: 25,
        amount: 10,
        reason: ClawbackReason.SCALPING,
        reference: 'CB-1',
        at: '2026-11-08T00:00:00Z'
      },
      scope: 'exchange',
      commission: 200,
      splitRates: { r1: 65, r2: 35 },
      recipients: [
        {
          id: 'r-1',
          name: 'Nguyen Van A',
          shortName: 'Van A',
          initials: 'NA',
          avatarTone: 2,
          level: 'F0',
          role: 'self',
          sharePercent: 30,
          original: 120.5,
          clawback: 0
        },
        expect.objectContaining({ id: 'r-2', role: 'trader', sharePercent: 70 })
      ]
    });
  });

  it('applies defaults when optional fields are missing (exchange via persona f0)', async () => {
    payload = { ticket: 'T1', symbol: 'EURUSD', closedAt: 'a', statementAt: 'b' };

    const trade = await tradesService.getTrade('T1', 'f0');

    expect(trade).toMatchObject({
      scope: 'exchange',
      volume: 0,
      mt5Account: 'MT5-882190',
      broker: ACTIVE_TENANT.name,
      brokerUrl: '',
      currency: 'USD',
      status: 'settled',
      clawback: null,
      commission: 0,
      splitRates: { r1: 70, r2: 40 },
      recipients: []
    });
  });

  it('maps a branch-scope trade chosen by persona f1', async () => {
    payload = {
      ...baseDto,
      clawback: null,
      branchAmount: '84',
      recipients: [recipientDto({ level: 'F1' })]
    };

    const trade = await tradesService.getTrade('88812345', 'f1');

    expect(trade).toMatchObject({
      scope: 'branch',
      branchAmount: 84,
      traderRate: 40,
      clawback: null
    });
    expect(trade && 'recipients' in trade && trade.recipients).toHaveLength(1);
  });

  it('maps an own-scope trade for personas f2 and f2-unlinked, defaulting clawback reason', async () => {
    payload = {
      ...baseDto,
      clawback: { ratePercent: 10, amount: 2, reference: 'CB-2', at: 'x' },
      rebate: '33.6',
      rebateClawback: 3,
      balanceAfterClawback: '500'
    };

    const f2 = await tradesService.getTrade('88812345', 'f2');
    const unlinked = await tradesService.getTrade('88812345', 'f2-unlinked');

    expect(f2).toMatchObject({
      scope: 'own',
      rebate: 33.6,
      rebateClawback: 3,
      balanceAfterClawback: 500,
      clawback: { reason: 'scalping', ratePercent: 10, amount: 2 }
    });
    expect(unlinked?.scope).toBe('own');
  });

  it('honours an explicit scope over the persona default', async () => {
    payload = { ...baseDto, scope: 'own', rebate: 1 };

    const trade = await tradesService.getTrade('88812345', 'f0');

    expect(trade?.scope).toBe('own');
  });

  it('uses persona default user id when no tenant user id is supplied', async () => {
    payload = { ...baseDto };

    await tradesService.getTrade('T9', 'f1', 'tenant-x');

    expect(lastUrl).toContain('/trades/tenant-x/10000000-0000-0000-0000-000000000002/T9');
  });

  it('returns null for empty data and for HTTP errors', async () => {
    payload = null;
    expect(await tradesService.getTrade('T1')).toBeNull();

    status = 404;
    payload = { message: 'not found' };
    expect(await tradesService.getTrade('T1')).toBeNull();
  });
});
