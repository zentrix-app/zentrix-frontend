import { afterEach, describe, expect, it, mock } from 'bun:test';
import { NextRequest } from 'next/server';
import { GET, POST } from '@/app/api/notifications/route';
import { SERVICE_CONFIGS } from '@/lib/gateway/constants';

const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
});

const NOTIF = SERVICE_CONFIGS.NOTIFICATION.baseUrl;
const WALLET = SERVICE_CONFIGS.WALLET.baseUrl;

type Responder = (url: string) => Response | Promise<Response>;

function stubFetch(responder: Responder): string[] {
  const urls: string[] = [];
  globalThis.fetch = mock(async (url: string | URL | Request) => {
    urls.push(url.toString());
    return responder(url.toString());
  }) as unknown as typeof fetch;
  return urls;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const enc = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');

function jwt(claims: Record<string, unknown>): string {
  return `${enc({ alg: 'HS256' })}.${enc(claims)}.sig`;
}

const EXP = Math.floor(Date.now() / 1000) + 3600;
const DEFAULT_AUTH = {
  authorization: `Bearer ${jwt({ tenant_id: 'T1', tenant_user_id: 'U1', exp: EXP })}`
};

const call = (headers: Record<string, string> = DEFAULT_AUTH) =>
  GET(new NextRequest('http://localhost/api/notifications', { headers }));

describe('POST /api/notifications', () => {
  const markAll = () =>
    POST(
      new NextRequest('http://localhost:3000/api/notifications', {
        method: 'POST',
        headers: { ...DEFAULT_AUTH, origin: 'http://localhost:3000' }
      })
    );

  it('never reports a failed update as done', async () => {
    stubFetch(() => json({}, 403));
    const refused = await markAll();
    expect(refused.status).toBe(403);
    expect((await refused.json()).error.status).toBe(403);

    stubFetch(() => {
      throw new Error('down');
    });
    expect((await markAll()).status).toBe(503);
  });
});

describe('GET /api/notifications characterization', () => {
  it('builds upstream URLs from token claims and forwards the bearer token', async () => {
    const token = jwt({ tenant_id: 'T1', tenant_user_id: 'U1', sub: 'S1', exp: EXP });
    const seen: Array<string | null> = [];
    const urls = stubFetch(() => json([]));
    const spy = globalThis.fetch;
    globalThis.fetch = mock(async (url: string | URL | Request, init?: RequestInit) => {
      seen.push(new Headers(init?.headers).get('authorization'));
      return spy(url);
    }) as unknown as typeof fetch;

    await call({ authorization: `Bearer ${token}` });
    expect(urls).toEqual([
      `${NOTIF}/api/v1/notifications`,
      `${WALLET}/api/v1/wallet/withdrawals?limit=5`,
      `${WALLET}/api/v1/wallet/trades/T1/U1?limit=5`
    ]);
    expect(seen).toEqual([`Bearer ${token}`, `Bearer ${token}`, `Bearer ${token}`]);
  });

  it('prefers the cookie token and rejects requests without one', async () => {
    const cookieToken = jwt({ tenant_id: 'T2', tenant_user_id: 'U2', exp: EXP });
    const urls = stubFetch(() => json([]));
    await call({ cookie: `zentrix_access_token=${cookieToken}`, authorization: 'Bearer other' });
    expect(urls.at(-1)).toBe(`${WALLET}/api/v1/wallet/trades/T2/U2?limit=5`);

    const urls2 = stubFetch(() => json([]));
    expect((await call({})).status).toBe(401);
    expect(urls2).toEqual([]);
  });

  it('rejects non-bearer and expired credentials without calling upstreams', async () => {
    const urls = stubFetch(() => json([]));
    expect((await call({ authorization: 'Basic abc' })).status).toBe(401);
    const expired = jwt({ tenant_id: 'T1', tenant_user_id: 'U1', exp: 1 });
    expect((await call({ authorization: `Bearer ${expired}` })).status).toBe(401);
    expect(urls).toEqual([]);
  });

  it('skips wallet upstreams when the token has no tenant membership', async () => {
    const urls = stubFetch(() => json([]));
    await call({ authorization: `Bearer ${jwt({ sub: 'S3', exp: EXP })}` });
    expect(urls).toEqual([`${NOTIF}/api/v1/notifications`]);
  });

  it('maps persisted notifications, accepting {data} or array shapes', async () => {
    const items = [
      {
        id: 'n1',
        title: 'T',
        message: 'M',
        status: 'READ',
        created_at: '2024-01-02T00:00:00Z',
        topic: 'withdrawals-status-updated',
        metadata: { kind: 'REBATE' }
      },
      { id: 'n2', title: 'T2', message: 'M2', status: 'NEW', created_at: '2024-01-03T00:00:00Z' }
    ];
    for (const body of [{ data: items }, items]) {
      stubFetch((url) => (url.includes('/api/v1/notifications') ? json(body) : json([])));
      const data = (await (await call()).json()).data;
      expect(data.total).toBe(2);
      expect(data.unreadCount).toBe(1);
      expect(data.notifications).toEqual([
        {
          id: 'n2',
          kind: 'system',
          title: 'T2',
          body: 'M2',
          status: 'unread',
          createdAt: '2024-01-03T00:00:00Z',
          href: undefined
        },
        {
          id: 'n1',
          kind: 'commission',
          title: 'T',
          body: 'M',
          status: 'read',
          createdAt: '2024-01-02T00:00:00Z',
          href: '/dashboard/wallet'
        }
      ]);
    }
  });

  it.each([
    ['commission', 'commission'],
    ['Rebate', 'commission'],
    ['CLAWBACK', 'clawback'],
    ['withdrawal', 'withdrawal'],
    ['network', 'network'],
    ['whatever', 'system'],
    [42, 'system']
  ])('normalizes kind %p to %s', async (raw, expected) => {
    stubFetch((url) =>
      url.includes('/api/v1/notifications')
        ? json([
            { id: 'n', title: 't', message: 'm', created_at: '2024-01-01', metadata: { kind: raw } }
          ])
        : json([])
    );
    const data = (await (await call()).json()).data;
    expect(data.notifications[0].kind).toBe(expected);
  });

  it('maps withdrawals (limit 5, confirmed vs pending, defaults)', async () => {
    const wds = Array.from({ length: 7 }, (_, i) => ({
      id: `w${i}`,
      amount: '12.345',
      asset: i === 0 ? undefined : 'BTC',
      status: i === 0 ? 'SUCCESS' : i === 1 ? 'CONFIRMED' : 'PENDING',
      created_at: `2024-02-0${i + 1}T00:00:00Z`
    }));
    stubFetch((url) => (url.includes('/withdrawals') ? json({ data: wds }) : json([])));
    const data = (await (await call()).json()).data;
    expect(data.total).toBe(5);
    const byId = new Map<string, Record<string, unknown>>(
      data.notifications.map((n: Record<string, unknown>) => [n.id as string, n])
    );
    expect(byId.get('wd-w0-CONFIRMED')).toMatchObject({
      kind: 'withdrawal',
      title: 'Rút 12.35 USDT thành công',
      body: 'Mã lệnh: #WD-W0 · Đã giải ngân on-chain',
      status: 'unread',
      href: '/dashboard/wallet'
    });
    expect(byId.get('wd-w1-CONFIRMED')?.title).toBe('Rút 12.35 BTC thành công');
    expect(byId.get('wd-w2-PENDING')).toMatchObject({
      title: 'Lệnh rút 12.35 BTC đang xử lý',
      body: 'Mã lệnh: #WD-W2 · Đang chờ xử lý'
    });
    expect(byId.has('wd-w5-PENDING')).toBe(false);
    expect(data.notifications[0].id).toBe('wd-w4-PENDING');
  });

  it('uses createdAt camelCase and zero amount fallbacks for withdrawals', async () => {
    stubFetch((url) =>
      url.includes('/withdrawals')
        ? json([{ id: 'x', createdAt: '2024-05-05T00:00:00Z', status: 'PENDING' }])
        : json([])
    );
    const n = (await (await call()).json()).data.notifications[0];
    expect(n.createdAt).toBe('2024-05-05T00:00:00Z');
    expect(n.title).toBe('Lệnh rút 0.00 USDT đang xử lý');
  });

  it('maps trades (limit 5, no invented account)', async () => {
    const trades = Array.from({ length: 6 }, (_, i) => ({
      ticket: 100 + i,
      rebateUsd: 1.234,
      lots: 0.5,
      tradingAccountNumber: i === 0 ? undefined : 'ACC1',
      closeTime: `2024-03-0${i + 1}T00:00:00Z`
    }));
    stubFetch((url) => (url.includes('/trades/') ? json({ data: trades }) : json([])));
    const data = (await (await call()).json()).data;
    expect(data.total).toBe(5);
    const first = data.notifications.at(-1);
    expect(first).toEqual({
      id: 'trade-TRADE-100',
      kind: 'commission',
      title: 'Hoa hồng +1.23 USD',
      body: 'Lệnh #100 · — (0.5 lot)',
      status: 'unread',
      createdAt: '2024-03-01T00:00:00Z',
      href: '/dashboard/trades/100'
    });
    expect(data.notifications[0].body).toBe('Lệnh #104 · ACC1 (0.5 lot)');
  });

  const inbox = [{ id: 'n1', title: 't', message: 'm', created_at: '2024-01-01' }];

  it.each([401, 403, 429, 500])('passes on a %d of the inbox itself', async (status) => {
    stubFetch((url) =>
      url.includes('/api/v1/notifications') ? json({ message: 'secret detail' }, status) : json([])
    );
    const res = await call();
    expect(res.status).toBe(status);
    const body = await res.json();
    expect(body).toMatchObject({ success: false, error: { status } });
    expect(JSON.stringify(body)).not.toContain('secret detail');
  });

  it.each(['/withdrawals', '/trades/'])('passes on a refusal of %s', async (path) => {
    stubFetch((url) => (url.includes(path) ? json({}, 403) : json(inbox)));
    expect((await call()).status).toBe(403);
  });

  it('answers 503 when the inbox is unreachable', async () => {
    stubFetch(() => {
      throw new Error('down');
    });
    expect((await call()).status).toBe(503);
  });

  it('keeps the inbox when only the wallet is down', async () => {
    stubFetch((url) => (url.includes('/wallet/') ? json({}, 500) : json(inbox)));
    const res = await call();
    expect(res.status).toBe(200);
    expect((await res.json()).data.total).toBe(1);
  });

  it('skips failed and invalid-JSON wallet upstreams and still returns 200', async () => {
    stubFetch((url) => {
      if (url.includes('/api/v1/notifications')) return json([]);
      if (url.includes('/withdrawals')) throw new Error('down');
      return new Response('not json', { status: 200 });
    });
    const res = await call();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      success: true,
      data: { notifications: [], total: 0, unreadCount: 0 }
    });
  });

  it('ignores non-array payloads', async () => {
    stubFetch(() => json({ data: 'nope' }));
    expect((await (await call()).json()).data.total).toBe(0);
  });

  it('aborts the whole aggregation on item mapping errors but keeps already-collected items', async () => {
    stubFetch((url) =>
      url.includes('/api/v1/notifications')
        ? json([{ id: 'n1', title: 't', message: 'm', created_at: '2024-01-01' }])
        : url.includes('/withdrawals')
          ? json([null])
          : json([{ ticket: 1, closeTime: '2024-01-01' }])
    );
    const data = (await (await call()).json()).data;
    expect(data.notifications.map((n: { id: string }) => n.id)).toEqual(['n1']);
  });
});
