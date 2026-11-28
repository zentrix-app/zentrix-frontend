import { afterEach, describe, expect, it, mock } from 'bun:test';
import { toPayoutWallet } from '@/features/settings-center/mappers';
import { settingsCenterService } from '@/features/settings-center/service';

const wallet = (over: Record<string, unknown>) => ({
  status: 'ACTIVE',
  is_default: false,
  ...over
});

function respondWith(body: unknown) {
  globalThis.fetch = mock(
    async () =>
      new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })
  ) as unknown as typeof fetch;
}

describe('toPayoutWallet (settings payout card)', () => {
  it('prefers an ACTIVE wallet over a PENDING_OTP default', () => {
    const picked = toPayoutWallet([
      wallet({ wallet_address: '0xpending', status: 'PENDING_OTP', is_default: true }),
      wallet({ wallet_address: '0xactive' })
    ]);
    expect(picked).toEqual({ address: '0xactive', verified: true });
  });

  it('prefers the default among ACTIVE wallets', () => {
    const picked = toPayoutWallet([
      wallet({ wallet_address: '0xa' }),
      wallet({ wallet_address: '0xb', is_default: true })
    ]);
    expect(picked?.address).toBe('0xb');
  });

  it('shows a PENDING_OTP wallet as unverified when nothing is ACTIVE', () => {
    const picked = toPayoutWallet([wallet({ wallet_address: '0xp', status: 'PENDING_OTP' })]);
    expect(picked).toEqual({ address: '0xp', verified: false });
  });
});

describe('settingsCenterService.getPayoutWallet shapes', () => {
  const origFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = origFetch;
  });

  it('maps a Go null slice to no wallet and rejects other shapes', async () => {
    respondWith({ data: null });
    expect(await settingsCenterService.getPayoutWallet('t', 'u')).toBeNull();
    respondWith([]);
    expect(await settingsCenterService.getPayoutWallet('t', 'u')).toBeNull();
    respondWith({ data: 'oops' });
    await expect(settingsCenterService.getPayoutWallet('t', 'u')).rejects.toThrow();
  });
});
