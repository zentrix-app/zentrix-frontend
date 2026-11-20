import { describe, expect, it } from 'bun:test';
import {
  walletKeys,
  useWalletBalances,
  usePayoutWallets,
  useWithdrawalsHistory,
  useCreatePayoutWallet,
  useSetDefaultPayoutWallet,
  useCreateWithdrawal
} from '@/features/wallet-center/api/queries';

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
    expect(walletKeys.withdrawals()).toEqual(['wallet', 'withdrawals']);
  });

  it('exports all standard wallet hooks as functions', () => {
    expect(typeof useWalletBalances).toBe('function');
    expect(typeof usePayoutWallets).toBe('function');
    expect(typeof useWithdrawalsHistory).toBe('function');
    expect(typeof useCreatePayoutWallet).toBe('function');
    expect(typeof useSetDefaultPayoutWallet).toBe('function');
    expect(typeof useCreateWithdrawal).toBe('function');
  });
});
