import { describe, expect, it } from 'bun:test';
import {
  payoutKeys,
  usePayoutStatus,
  useHotWalletBalance,
  useRetryPayout
} from '@/features/payout/api/queries';

describe('Payout React Query Keys and Hooks', () => {
  it('generates consistent payout query keys', () => {
    expect(payoutKeys.all).toEqual(['payout']);
    expect(payoutKeys.detail('wd-001')).toEqual(['payout', 'detail', 'wd-001']);
    expect(payoutKeys.hotWallet()).toEqual(['payout', 'hot-wallet']);
  });

  it('exports all standard payout hooks as functions', () => {
    expect(typeof usePayoutStatus).toBe('function');
    expect(typeof useHotWalletBalance).toBe('function');
    expect(typeof useRetryPayout).toBe('function');
  });
});
