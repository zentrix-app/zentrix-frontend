import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test';
import { payoutService } from '@/features/payout/service';
import { PayoutChainType } from '@/features/payout/types';

const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';

function respondWith(body: unknown) {
  globalThis.fetch = mock(
    async () =>
      new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })
  ) as unknown as typeof fetch;
}

describe('payout hot-wallet mapping (characterization)', () => {
  const origFetch = globalThis.fetch;
  beforeEach(() => {
    globalThis.fetch = origFetch;
  });
  afterEach(() => {
    globalThis.fetch = origFetch;
  });

  it('maps a wrapped payload with snake_case fields', async () => {
    respondWith({
      data: {
        address: '0xabc0000000000000000000000000000000000001',
        balance: '1250.5',
        currency: 'USDT',
        updated_at: '2026-03-30T10:00:00Z'
      }
    });
    expect(await payoutService.getHotWalletBalance()).toEqual({
      chainType: PayoutChainType.EVM,
      address: '0xabc0000000000000000000000000000000000001',
      balance: 1250.5,
      currency: 'USDT',
      updatedAt: '2026-03-30T10:00:00Z'
    });
  });

  it('falls back to token_usdt, default currency, zero address and a generated timestamp', async () => {
    respondWith({ address: 'not-hex', token_usdt: 42 });
    const result = await payoutService.getHotWalletBalance();
    expect(result.address).toBe(ZERO_ADDRESS);
    expect(result.balance).toBe(42);
    expect(result.currency).toBe('USDT');
    expect(Number.isNaN(Date.parse(result.updatedAt))).toBe(false);
  });

  it('defaults balance to 0 when neither balance field is present', async () => {
    respondWith({});
    const result = await payoutService.getHotWalletBalance();
    expect(result.balance).toBe(0);
    expect(result.address).toBe(ZERO_ADDRESS);
  });
});
