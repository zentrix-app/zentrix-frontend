import { describe, expect, it } from 'bun:test';
import { pickPayoutWallet } from '@/features/settings-center/service';

const wallet = (over: Record<string, unknown>) => ({
  id: String(over.wallet_address),
  tenant_user_id: 'tu-1',
  status: 'ACTIVE',
  is_default: false,
  created_at: '2026-11-01T00:00:00Z',
  ...over
});

describe('pickPayoutWallet (settings payout card)', () => {
  it('prefers an ACTIVE wallet over a PENDING_OTP default', () => {
    const picked = pickPayoutWallet([
      wallet({ wallet_address: '0xpending', status: 'PENDING_OTP', is_default: true }),
      wallet({ wallet_address: '0xactive' })
    ]);
    expect(picked).toEqual({ address: '0xactive', verified: true });
  });

  it('prefers the default among ACTIVE wallets', () => {
    const picked = pickPayoutWallet([
      wallet({ wallet_address: '0xa' }),
      wallet({ wallet_address: '0xb', is_default: true })
    ]);
    expect(picked?.address).toBe('0xb');
  });

  it('shows a PENDING_OTP wallet as unverified when nothing is ACTIVE', () => {
    const picked = pickPayoutWallet({
      data: [wallet({ wallet_address: '0xp', status: 'PENDING_OTP' })]
    });
    expect(picked).toEqual({ address: '0xp', verified: false });
  });

  it('maps a Go null slice to no wallet and rejects other shapes', () => {
    expect(pickPayoutWallet(null)).toBeNull();
    expect(pickPayoutWallet([])).toBeNull();
    expect(() => pickPayoutWallet({ data: 'oops' })).toThrow();
  });
});
