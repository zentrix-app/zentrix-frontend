import { describe, expect, it } from 'bun:test';
import {
  walletKeys,
  useWalletBalances,
  usePayoutWallets,
  useWithdrawalsHistory,
  useRegisterPayoutWallet,
  useVerifyPayoutWalletOtp,
  useCreateWithdrawal
} from '@/features/wallet-center/queries';

describe('Wallet React Query Keys and Hooks', () => {
  it('generates consistent query keys', () => {
    expect(walletKeys.all).toEqual(['wallet']);
    expect(walletKeys.balances('binance', 'usr-1')).toEqual([
      'wallet',
      'balances',
      'binance',
      'usr-1'
    ]);
    expect(walletKeys.balances()).toEqual(['wallet', 'balances', 'default', 'me']);
    expect(walletKeys.wallets()).toEqual(['wallet', 'payout-wallets']);
    // Mutations invalidate the bare key, which must prefix every tenant-scoped key
    expect(walletKeys.wallets('t-1', 'tu-1').slice(0, 2)).toEqual([...walletKeys.wallets()]);
    expect(walletKeys.withdrawals()).toEqual(['wallet', 'withdrawals']);
  });

  it('exports all standard wallet hooks as functions', () => {
    expect(typeof useWalletBalances).toBe('function');
    expect(typeof usePayoutWallets).toBe('function');
    expect(typeof useWithdrawalsHistory).toBe('function');
    expect(typeof useRegisterPayoutWallet).toBe('function');
    expect(typeof useVerifyPayoutWalletOtp).toBe('function');
    expect(typeof useCreateWithdrawal).toBe('function');
  });
});
