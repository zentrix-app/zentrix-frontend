import { describe, expect, it, mock, beforeEach, afterEach } from 'bun:test';
import { walletService, WalletService } from '@/features/wallet-center/service';
import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { GET as walletGet } from '@/app/api/wallet/[...path]/route';
import { PayoutWalletStatus, WithdrawalDtoStatus } from '@/features/wallet-center/types';

interface CapturedCall {
  url: string;
  method: string;
  body: Record<string, unknown> | null;
}

const ADDRESS = '0x1234567890123456789012345678901234567890';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

function backendWallet(status: string, isDefault: boolean) {
  return {
    id: 'pw-001',
    tenant_user_id: 'tu-1',
    wallet_address: ADDRESS.toLowerCase(),
    status,
    is_default: isDefault,
    created_at: '2026-11-01T00:00:00Z'
  };
}

describe('WalletService & BFF Gateway', () => {
  const origFetch = globalThis.fetch;
  let calls: CapturedCall[] = [];
  let failWith: number | null = null;

  beforeEach(() => {
    calls = [];
    failWith = null;
    globalThis.fetch = mock(async (url: string | URL | Request, init?: RequestInit) => {
      const urlStr = url.toString();
      const method = (init?.method || 'GET').toUpperCase();
      calls.push({
        url: urlStr,
        method,
        body: typeof init?.body === 'string' ? JSON.parse(init.body) : null
      });
      if (failWith) {
        return json({ status_code: failWith, message: 'upstream failed' }, failWith);
      }
      if (urlStr.includes('/balances/')) {
        return json({
          status_code: 200,
          data: {
            tenant_id: 'default',
            tenant_user_id: 'test-user',
            currency: 'USD',
            available_balance: '15240.5',
            pending_balance: '0',
            total_withdrawn: '8500'
          }
        });
      }
      if (urlStr.endsWith('/payout-wallets/verify-otp')) {
        return json({ status_code: 200, data: backendWallet('ACTIVE', true) });
      }
      if (urlStr.endsWith('/payout-wallets') && method === 'POST') {
        return json(
          {
            status_code: 201,
            data: { wallet: backendWallet('PENDING_OTP', false), otp_code: '654321' }
          },
          201
        );
      }
      if (urlStr.includes('/payout-wallets/')) {
        return json({ status_code: 200, data: [backendWallet('ACTIVE', true)] });
      }
      if (urlStr.includes('/withdrawals/request')) {
        return json({
          status_code: 201,
          data: {
            id: 'wd-001',
            status: 'PENDING',
            amount: '500',
            receive_amount: '499.8',
            fee: '0.2',
            user_wallet_id: 'pw-001'
          }
        });
      }
      if (urlStr.includes('/withdrawals/empty')) {
        return json({ status_code: 200, data: null });
      }
      if (urlStr.includes('/withdrawals')) {
        return json({
          status_code: 200,
          data: [
            {
              id: 'wd-001',
              amount: '500',
              fee: '0.2',
              receive_amount: '499.8',
              status: 'CONFIRMED',
              tx_hash: '0x123',
              confirmed_block: 38192011
            },
            {
              id: 'wd-002',
              amount: '20',
              fee: '0.2',
              receive_amount: '19.8',
              status: 'FAILED',
              failure_reason: 'daily payout limit reached, please retry after 00:00 UTC'
            }
          ]
        });
      }
      return json({ data: {} });
    }) as unknown as typeof fetch;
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

  it('getBalances maps decimal strings to numbers', async () => {
    const balances = await walletService.getBalances('default', 'test-user');
    expect(balances.availableBalance).toBe(15240.5);
    expect(balances.totalWithdrawn).toBe(8500);
  });

  it('getPayoutWallets maps status and only ACTIVE counts as verified', async () => {
    const wallets = await walletService.getPayoutWallets('t-1', 'tu-1');
    expect(wallets).toHaveLength(1);
    expect(wallets[0].status).toBe(PayoutWalletStatus.ACTIVE);
    expect(wallets[0].verified).toBe(true);
    expect(wallets[0].isDefault).toBe(true);
    expect(wallets[0].address).toBe(ADDRESS.toLowerCase());
  });

  it('registerPayoutWallet posts the backend DTO shape and ignores the dev OTP', async () => {
    const wallet = await walletService.registerPayoutWallet({
      tenantId: 't-1',
      tenantUserId: 'tu-1',
      walletAddress: ADDRESS
    });
    expect(calls[0].method).toBe('POST');
    expect(calls[0].url).toEndWith('/api/wallet/payout-wallets');
    expect(calls[0].body).toEqual({
      tenant_id: 't-1',
      tenant_user_id: 'tu-1',
      wallet_address: ADDRESS
    });
    expect(wallet.id).toBe('pw-001');
    expect(wallet.status).toBe(PayoutWalletStatus.PENDING_OTP);
    expect(wallet.verified).toBe(false);
    expect(JSON.stringify(wallet)).not.toContain('654321');
  });

  it('verifyPayoutWalletOtp posts user_wallet_id + otp_code and returns the ACTIVE wallet', async () => {
    const wallet = await walletService.verifyPayoutWalletOtp({
      tenantId: 't-1',
      tenantUserId: 'tu-1',
      userWalletId: 'pw-001',
      otpCode: '482913'
    });
    expect(calls[0].url).toEndWith('/api/wallet/payout-wallets/verify-otp');
    expect(calls[0].body).toEqual({
      tenant_id: 't-1',
      tenant_user_id: 'tu-1',
      user_wallet_id: 'pw-001',
      otp_code: '482913'
    });
    expect(wallet.verified).toBe(true);
  });

  it('getWithdrawals maps records including confirmed block', async () => {
    const withdrawals = await walletService.getWithdrawals('t-1', 'tu-1');
    expect(withdrawals).toHaveLength(2);
    expect(withdrawals[0].amount).toBe(500);
    expect(withdrawals[0].failureReason).toBeUndefined();
    expect(withdrawals[1].failureReason).toBe(
      'daily payout limit reached, please retry after 00:00 UTC'
    );
    expect(withdrawals[0].netAmount).toBe(499.8);
    expect(withdrawals[0].confirmedBlock).toBe(38192011);
  });

  it('getWithdrawals treats a null list (Go empty slice) as empty', async () => {
    const withdrawals = await walletService.getWithdrawals('empty', 'tu-1');
    expect(withdrawals).toEqual([]);
  });

  it('propagates backend failures instead of returning zero balances or empty lists', async () => {
    failWith = 500;
    await expect(walletService.getBalances('t-1', 'tu-1')).rejects.toThrow('upstream failed');
    await expect(walletService.getPayoutWallets('t-1', 'tu-1')).rejects.toThrow();
    await expect(walletService.getWithdrawals('t-1', 'tu-1')).rejects.toThrow();
  });

  it('createWithdrawal sends the caller idempotency key unchanged', async () => {
    const response = await walletService.createWithdrawal({
      tenantId: 't-1',
      tenantUserId: 'tu-1',
      amount: 500,
      userWalletId: 'pw-001',
      walletAddress: ADDRESS,
      idempotencyKey: 'wd-fixed-key'
    });
    expect(calls[0].body).toEqual({
      tenant_id: 't-1',
      tenant_user_id: 'tu-1',
      user_wallet_id: 'pw-001',
      amount: '500',
      idempotency_key: 'wd-fixed-key',
      wallet_address: ADDRESS
    });
    expect(response.status).toBe(WithdrawalDtoStatus.PENDING);
    expect(response.amount).toBe(500);
  });

  it('createWithdrawal refuses to send without an idempotency key', async () => {
    await expect(
      walletService.createWithdrawal({
        tenantId: 't-1',
        tenantUserId: 'tu-1',
        amount: 500,
        idempotencyKey: ''
      })
    ).rejects.toThrow('idempotencyKey');
    expect(calls).toHaveLength(0);
  });
});
