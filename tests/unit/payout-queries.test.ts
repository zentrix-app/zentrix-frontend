import { afterEach, describe, expect, it, mock } from 'bun:test';
import { QueryClient, QueryObserver } from '@tanstack/react-query';
import {
  payoutKeys,
  payoutStatusOptions,
  usePayoutStatuses,
  useHotWalletBalance
} from '@/features/payout/queries';
import { walletKeys } from '@/lib/query-keys';
import { refreshWalletUntilBooked } from '@/features/wallet-center/queries';

const origFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = origFetch;
});

const PAYOUT_NOT_FOUND = { success: false, message: 'x' };
const payout = (status: string) => ({ success: true, data: { withdrawal_id: 'w1', status } });

describe('payout polling', () => {
  const intervalAfter = async (body: unknown, status = 200) => {
    globalThis.fetch = mock(async () => Response.json(body, { status })) as unknown as typeof fetch;
    const client = new QueryClient();
    const options = payoutStatusOptions('w1');
    await client.fetchQuery(options).catch(() => null);
    const query = client.getQueryCache().find({ queryKey: options.queryKey });
    const interval = options.refetchInterval;
    if (typeof interval !== 'function' || !query) throw new Error('expected a polled query');
    return interval(query as never);
  };

  it('keeps asking while payout-svc does not know a new withdrawal yet', async () => {
    expect(await intervalAfter(PAYOUT_NOT_FOUND, 404)).toBe(5000);
  });

  it('asks less often for a queued payout and stops at the final status', async () => {
    expect(await intervalAfter(payout('QUEUED'))).toBe(60_000);
    expect(await intervalAfter(payout('CONFIRMED'))).toBe(false);
  });

  it('reloads the wallet again while the finished payout is not booked there', async () => {
    const client = new QueryClient();
    // wallet-svc books the payout after the first reload
    const balances = ['pending', 'pending', 'withdrawn'];
    const observer = new QueryObserver(client, {
      queryKey: walletKeys.balances('t', 'u'),
      queryFn: () => balances.shift() ?? 'withdrawn'
    });
    const booked = Promise.withResolvers<void>();
    const unsubscribe = observer.subscribe(({ data }) => data === 'withdrawn' && booked.resolve());
    const stop = refreshWalletUntilBooked(client, 5);
    await booked.promise;
    stop();
    unsubscribe();
    expect(client.getQueryData<string>(walletKeys.balances('t', 'u'))).toBe('withdrawn');
  });
});

describe('Payout React Query Keys and Hooks', () => {
  it('generates consistent payout query keys', () => {
    expect(payoutKeys.all).toEqual(['payout']);
    expect(payoutKeys.detail('wd-001')).toEqual(['payout', 'detail', 'wd-001']);
    expect(payoutKeys.hotWallet()).toEqual(['payout', 'hot-wallet']);
  });

  it('exports all standard payout hooks as functions', () => {
    expect(typeof usePayoutStatuses).toBe('function');
    expect(typeof useHotWalletBalance).toBe('function');
  });
});
