import { describe, expect, it } from 'bun:test';
import { payoutService, PayoutService } from '@/lib/services/payout.service';
import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { GET as payoutGet } from '@/app/api/payout/[...path]/route';

describe('PayoutService & BFF Gateway', () => {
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
    expect(status.status).toBe('CONFIRMED');
    expect(status.toAddress.startsWith('0x')).toBe(true);
    expect(status.txHash).toBeDefined();
    expect(typeof status.receiveAmount).toBe('number');
  });

  it('getHotWalletBalance returns admin hot wallet information', async () => {
    const hotWallet = await payoutService.getHotWalletBalance();
    expect(hotWallet).toBeDefined();
    expect(hotWallet.chainType).toBe('EVM');
    expect(hotWallet.address.startsWith('0x')).toBe(true);
    expect(typeof hotWallet.balance).toBe('number');
    expect(hotWallet.balance).toBeGreaterThan(0);
  });

  it('retryPayout sends retry request and returns broadcast status', async () => {
    const res = await payoutService.retryPayout('wd-failed-001');
    expect(res).toBeDefined();
    expect(res.status).toBe('BROADCAST');
    expect(res.withdrawalId).toBe('wd-failed-001');
  });
});
