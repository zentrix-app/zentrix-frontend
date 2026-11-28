import { describe, expect, it, mock, beforeEach, afterEach } from 'bun:test';
import { walletService, WalletService } from '@/features/wallet-center/service';
import { ChainType, WithdrawalDtoStatus } from '@/features/wallet-center/types';
import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { GET as walletGet } from '@/app/api/wallet/[...path]/route';

describe('WalletService & BFF Gateway', () => {
  const origFetch = globalThis.fetch;

  beforeEach(() => {
    globalThis.fetch = mock(async (url: string | URL | Request, init?: RequestInit) => {
      const urlStr = url.toString();
      const method = (init?.method || 'GET').toUpperCase();
      if (urlStr.includes('/balances/')) {
        return new Response(
          JSON.stringify({
            tenant_id: 'default',
            tenant_user_id: 'test-user',
            currency: 'USD',
            available_balance: 15240.5,
            pending_balance: 0,
            total_withdrawn: 8500
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (urlStr.includes('/payout-wallets/') && urlStr.includes('/default')) {
        return new Response(
          JSON.stringify({
            success: true,
            defaultWalletId: 'pw-001'
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (urlStr.includes('/payout-wallets')) {
        if (method === 'POST') {
          return new Response(
            JSON.stringify({
              id: 'pw-001',
              address: '0x1234567890123456789012345678901234567890',
              wallet_address: '0x1234567890123456789012345678901234567890',
              chainType: ChainType.EVM,
              is_default: false,
              status: 'ACTIVE'
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response(
          JSON.stringify({
            data: [
              {
                id: 'pw-001',
                wallet_address: '0x1234567890123456789012345678901234567890',
                is_default: true,
                status: 'ACTIVE'
              }
            ]
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (urlStr.includes('/withdrawals/request')) {
        return new Response(
          JSON.stringify({
            id: 'wd-001',
            status: 'REQUESTED',
            amount: 500,
            receive_amount: 499.8,
            fee: 0.2,
            user_wallet_id: 'pw-001'
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (urlStr.includes('/withdrawals')) {
        return new Response(
          JSON.stringify({
            data: [
              {
                id: 'wd-001',
                amount: 500,
                fee: 0.2,
                receive_amount: 499.8,
                status: 'CONFIRMED',
                tx_hash: '0x123'
              }
            ]
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ data: {} }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }) as any;
  });

  afterEach(() => {
    globalThis.fetch = origFetch;
  });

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
    expect(defaultWallet?.chainType).toBe(ChainType.EVM);
    expect(defaultWallet?.address.startsWith('0x')).toBe(true);
  });

  it('createPayoutWallet successfully creates a wallet record', async () => {
    const newWallet = await walletService.createPayoutWallet({
      chainType: ChainType.EVM,
      address: '0x1234567890123456789012345678901234567890',
      isDefault: false
    });
    expect(newWallet).toBeDefined();
    expect(newWallet.address).toBe('0x1234567890123456789012345678901234567890');
    expect(newWallet.chainType).toBe(ChainType.EVM);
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
    expect(response.status).toBe(WithdrawalDtoStatus.REQUESTED);
    expect(response.amount).toBe(500);
  });
});
