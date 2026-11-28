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
      if (urlStr.includes('/retry')) {
        return new Response(
          JSON.stringify({
            status: 'BROADCAST',
            withdrawalId: 'wd-failed-001',
            txHash: '0xretry12345'
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (urlStr.includes('/hot-wallet/balance')) {
        return new Response(
          JSON.stringify({
            address: '0x9876543210987654321098765432109876543210',
            balance: 50000,
            currency: 'USDT',
            chainType: 'EVM',
            updated_at: '2026-03-30T10:00:00Z'
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (urlStr.includes('/wd-001')) {
        return new Response(
          JSON.stringify({
            withdrawalId: 'wd-001',
            status: 'CONFIRMED',
            toAddress: '0x1234567890123456789012345678901234567890',
            txHash: '0xabcdef1234567890',
            receiveAmount: 499.8,
            amount: 500,
            fee: 0.2,
            chainType: 'EVM'
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({}), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }) as any;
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

  it('getPayoutStatus returns tracked payout details with tx_hash', async () => {
    const status = await payoutService.getPayoutStatus('wd-001');
    expect(status).toBeDefined();
    expect(status.withdrawalId).toBe('wd-001');
    expect(status.status).toBe(PayoutStatus.CONFIRMED);
    expect(status.toAddress.startsWith('0x')).toBe(true);
    expect(status.txHash).toBeDefined();
    expect(typeof status.receiveAmount).toBe('number');
  });

  it('getHotWalletBalance returns admin hot wallet information', async () => {
    const hotWallet = await payoutService.getHotWalletBalance();
    expect(hotWallet).toBeDefined();
    expect(hotWallet.chainType).toBe(PayoutChainType.EVM);
    expect(hotWallet.address.startsWith('0x')).toBe(true);
    expect(typeof hotWallet.balance).toBe('number');
    expect(hotWallet.balance).toBeGreaterThan(0);
  });

  it('retryPayout sends retry request and returns broadcast status', async () => {
    const res = await payoutService.retryPayout('wd-failed-001');
    expect(res).toBeDefined();
    expect(res.status).toBe(PayoutStatus.BROADCAST);
    expect(res.withdrawalId).toBe('wd-failed-001');
  });
});
