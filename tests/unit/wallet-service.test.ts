import { describe, expect, it } from 'bun:test';
import { walletService, WalletService } from '@/lib/services/wallet.service';
import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { GET as walletGet } from '@/app/api/wallet/[...path]/route';

describe('WalletService & BFF Gateway', () => {
  it('correctly configures WALLET service gateway constant', () => {
    expect(SERVICE_CONFIGS.WALLET).toBeDefined();
    expect(SERVICE_CONFIGS.WALLET.name).toBe('Wallet & Payout-Wallet Service');
    expect(SERVICE_CONFIGS.WALLET.prefix).toBe('/api/v1/wallet');
  });

  it('exposes wallet BFF route handlers', () => {
    expect(typeof walletGet).toBe('function');
  });

  it('walletService instance is correctly initialized with BaseService', () => {
    expect(walletService).toBeInstanceOf(WalletService);
  });

  it('getBalances returns balances structure', async () => {
    const balances = await walletService.getBalances('default', 'test-user');
    expect(balances).toBeDefined();
    expect(balances.currency).toBe('USD');
    expect(typeof balances.availableBalance).toBe('number');
    expect(typeof balances.pendingBalance).toBe('number');
    expect(typeof balances.totalWithdrawn).toBe('number');
  });

  it('getPayoutWallets returns array with default EVM wallet', async () => {
    const wallets = await walletService.getPayoutWallets();
    expect(Array.isArray(wallets)).toBe(true);
    expect(wallets.length).toBeGreaterThan(0);
    const defaultWallet = wallets.find((w) => w.isDefault);
    expect(defaultWallet).toBeDefined();
    expect(defaultWallet?.chainType).toBe('EVM');
    expect(defaultWallet?.address.startsWith('0x')).toBe(true);
  });

  it('createPayoutWallet successfully creates a wallet record', async () => {
    const newWallet = await walletService.createPayoutWallet({
      chainType: 'EVM',
      address: '0x1234567890123456789012345678901234567890',
      isDefault: false
    });
    expect(newWallet).toBeDefined();
    expect(newWallet.address).toBe('0x1234567890123456789012345678901234567890');
    expect(newWallet.chainType).toBe('EVM');
  });

  it('setDefaultPayoutWallet updates default wallet ID', async () => {
    const res = await walletService.setDefaultPayoutWallet('pw-001');
    expect(res.success).toBe(true);
    expect(res.defaultWalletId).toBe('pw-001');
  });

  it('getWithdrawals returns array of withdrawal records', async () => {
    const withdrawals = await walletService.getWithdrawals();
    expect(Array.isArray(withdrawals)).toBe(true);
    expect(withdrawals.length).toBeGreaterThan(0);
    expect(withdrawals[0].id).toBeDefined();
    expect(withdrawals[0].amount).toBeGreaterThan(0);
  });

  it('createWithdrawal submits a new withdrawal request with REQUESTED status', async () => {
    const response = await walletService.createWithdrawal({
      amount: 500,
      payoutWalletId: 'pw-001'
    });
    expect(response).toBeDefined();
    expect(response.status).toBe('REQUESTED');
    expect(response.amount).toBe(500);
  });
});
