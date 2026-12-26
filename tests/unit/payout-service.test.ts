import { describe, expect, it, mock, beforeEach, afterEach } from 'bun:test';
import { payoutService, PayoutService } from '@/features/payout/service';
import { PayoutChainType, PayoutStatus } from '@/features/payout/types';
import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { GET as payoutGet } from '@/app/api/payout/[...path]/route';

describe('PayoutService & BFF Gateway', () => {
  const origFetch = globalThis.fetch;

  beforeEach(() => {
    globalThis.fetch = mock(async (url: string | URL | Request) => {
      const urlStr = url.toString();
      if (urlStr.includes('/hot-wallet/balance')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              network: 'BNB Smart Chain (BEP-20)',
              native_gas_bnb: '3.500000',
              token_usdt: '50000.000000',
              tracked_count: 5
            }
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (urlStr.includes('/wd-001')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              withdrawal_id: 'wd-001',
              tenant_id: 't-1',
              tenant_user_id: 'u-1',
              status: 'CONFIRMED',
              to_address: '0x1234567890123456789012345678901234567890',
              tx_hash: '0xabcdef1234567890',
              receive_amount: '499.800000',
              amount: '500',
              fee: '0.2',
              confirmed_block: 38192011,
              broadcast_at: '2026-03-30T10:00:00Z',
              updated_at: '2026-03-30T10:01:00Z'
            }
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({}), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }) as unknown as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = origFetch;
  });

  it('correctly configures PAYOUT service gateway constant', () => {
    expect(SERVICE_CONFIGS.PAYOUT).toBeDefined();
    expect(SERVICE_CONFIGS.PAYOUT.name).toBe('EVM Payout Service');
    expect(SERVICE_CONFIGS.PAYOUT.prefix).toBe('/api/v1/payouts');
  });

  it('exposes payout BFF route handlers', () => {
    expect(typeof payoutGet).toBe('function');
  });

  it('payoutService instance is correctly initialized with BaseService', () => {
    expect(payoutService).toBeInstanceOf(PayoutService);
  });

  it('getPayoutStatus normalizes Go TrackedPayout snake_case payload', async () => {
    const status = await payoutService.getPayoutStatus('wd-001');
    expect(status).toBeDefined();
    expect(status.withdrawalId).toBe('wd-001');
    expect(status.status).toBe(PayoutStatus.CONFIRMED);
    expect(status.toAddress).toBe('0x1234567890123456789012345678901234567890');
    expect(status.txHash).toBe('0xabcdef1234567890');
    expect(status.receiveAmount).toBe(499.8);
    expect(status.confirmedBlock).toBe(38192011);
  });

  it('getHotWalletBalance normalizes Go HotWalletBalanceResponse', async () => {
    const hotWallet = await payoutService.getHotWalletBalance();
    expect(hotWallet).toBeDefined();
    expect(hotWallet.chainType).toBe(PayoutChainType.EVM);
    expect(hotWallet.network).toBe('BNB Smart Chain (BEP-20)');
    expect(hotWallet.nativeGasBnb).toBe(3.5);
    expect(hotWallet.balance).toBe(50000);
    expect(hotWallet.trackedCount).toBe(5);
  });
});
