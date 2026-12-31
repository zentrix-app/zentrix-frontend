import { afterEach, describe, expect, it, mock } from 'bun:test';
import { createTranslator } from 'next-intl';
import { renderToStaticMarkup } from 'react-dom/server';
import { NetworkService } from '@/features/network/service';
import { RateGap } from '@/features/network/types';
import home from '@/locales/vi/home.json';

mock.module('next-intl', () => ({
  useTranslations: (namespace: string) =>
    createTranslator({ locale: 'vi', messages: home, namespace: namespace as 'home' }),
  createTranslator
}));

const { RateGapNotice } = await import('@/features/home/components/rate-gap-notice');

const RATE = { rate: '70', of: 'total', since: '2026-12-01T00:00:00Z' };
const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

function gapsOf(rates: unknown, status = 200) {
  globalThis.fetch = mock(async (url: string) => {
    expect(String(url)).toContain('/api/wallet/agreements/mine');
    return Response.json({ success: status === 200, data: rates }, { status });
  }) as unknown as typeof fetch;
  return new NetworkService().getRateGaps();
}

describe('missing deals', () => {
  it.each([
    ['F1', null, null, false, [RateGap.NO_R1, RateGap.NO_R2]],
    ['F1', RATE, null, true, [RateGap.NO_R2]],
    ['F1', RATE, RATE, true, []],
    ['F2', null, null, false, [RateGap.NO_REBATE]],
    ['F2', null, null, true, []],
    ['F0', null, null, true, []]
  ])('of an %s with R1 %p and R2 %p', async (role, received, given, earns, expected) => {
    expect(await gapsOf({ role, received, given, earns })).toEqual(expected);
  });

  it('warns about nothing when the answer is missing or incomplete', async () => {
    expect(await gapsOf(null, 500)).toEqual([]);
    expect(await gapsOf({ role: 'F1', earns: true })).toEqual([]);
  });

  it('names neither a rate nor an upline to an F2', () => {
    const html = renderToStaticMarkup(<RateGapNotice gaps={[RateGap.NO_REBATE]} />);
    expect(html).toContain('Lệnh của bạn hiện chưa có hoàn phí.');
    expect(html).not.toMatch(/%|R1|R2|F0|F1|đại lý|nhánh/i);
  });
});
