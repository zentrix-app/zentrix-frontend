import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test';
import { tradeDetailHref } from '@/config/routes';
import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { tradesService } from '@/features/trades/service';
import { TradeFetchStatus, type TradeViewer } from '@/features/trades/types';
import { buildTargetUrl } from '@/lib/gateway/target-url';

const WALLET = { ...SERVICE_CONFIGS.WALLET, baseUrl: 'https://svc.internal' };
const PREFIX = 'https://svc.internal/api/v1/wallet/trades/';

const TICKETS: [string, string][] = [
  ['88812345', '88812345'],
  ['A#1', 'A%231'],
  ['A+B=C', 'A+B=C'],
  ['MT5 88 12', 'MT5%2088%2012'],
  ['a (b)*!', 'a%20%28b%29%2A%21'],
  ['x&y,z@w:1$', 'x&y,z@w:1$'],
  ['Lệnh 1', 'L%E1%BB%87nh%201'],
  ['A..1', 'A..1']
];
const REFUSED = [
  '..',
  '.',
  '',
  ' ',
  ' a',
  'a ',
  '.. ',
  'a/b',
  'a\\b',
  'a?b',
  '%2e%2e',
  '%23',
  'a;b',
  'a\tb',
  'a\nb',
  '\u0000',
  '\u2028'
];

describe('trade tickets', () => {
  it.each(TICKETS)('ticket %j reaches the wallet service', (ticket, encoded) => {
    expect(buildTargetUrl(WALLET, ['trades', ticket], '')).toBe(PREFIX + encoded);
    expect(buildTargetUrl(WALLET, ['trades', 't', 'u', ticket], 'a=1')).toBe(
      `${PREFIX}t/u/${encoded}?a=1`
    );
    expect(decodeURIComponent(tradeDetailHref(ticket).split('/').at(-1)!)).toBe(ticket);
    expect(tradeDetailHref(ticket)).not.toMatch(/[#? ]/);
  });

  it.each(REFUSED)('ticket %j is refused', (ticket) => {
    expect(buildTargetUrl(WALLET, ['trades', ticket], '')).toBeNull();
    expect(buildTargetUrl(WALLET, ['trades', 't', 'u', ticket], '')).toBeNull();
  });

  it('the wider pattern applies to the ticket position only', () => {
    const others = [
      ['A#1'],
      ['A#1', 'x'],
      ['trades', 'A#1', 'u'],
      ['trades', 'A#1', 'u', '1'],
      ['balances', 'A#1']
    ];
    for (const path of others) expect(buildTargetUrl(WALLET, path, '')).toBeNull();
    const payout = { ...SERVICE_CONFIGS.PAYOUT, baseUrl: 'https://svc.internal' };
    expect(buildTargetUrl(payout, ['trades', 'A#1'], '')).toBeNull();
  });
});

describe('trade tickets on server-rendered pages, which call the backend directly', () => {
  const env = process.env as Record<string, string | undefined>;
  const saved = { fetch: globalThis.fetch, url: env.WALLET_SERVICE_URL };
  const viewer = { tenantId: 't', tenantUserId: 'u' } as TradeViewer;
  const upstream = mock(async (_url: string) => new Response('{}', { status: 404 }));

  beforeEach(() => {
    env.WALLET_SERVICE_URL = 'https://svc.internal';
    globalThis.fetch = upstream as unknown as typeof fetch;
    upstream.mockClear();
  });
  afterEach(() => {
    globalThis.fetch = saved.fetch;
    if (saved.url === undefined) delete env.WALLET_SERVICE_URL;
    else env.WALLET_SERVICE_URL = saved.url;
  });

  it.each(TICKETS)('ticket %j is sent the way echo decodes it', async (ticket, encoded) => {
    await tradesService.getTrade(ticket, viewer);
    expect(upstream.mock.calls[0][0]).toBe(`${PREFIX}t/u/${encoded}`);
  });

  it.each(REFUSED)('ticket %j is a missing page and never reaches the backend', async (ticket) => {
    expect((await tradesService.getTrade(ticket, viewer)).status).toBe(TradeFetchStatus.NOT_FOUND);
    expect(upstream).not.toHaveBeenCalled();
  });
});
