import { afterEach, describe, expect, it, mock } from 'bun:test';
import { NextRequest } from 'next/server';
import { GET } from '@/app/api/notifications/route';
import type { InAppNotification } from '@/features/notifications/types';

const TENANT = '00000000-0000-0000-0000-000000009999';
const USER = '7d1f2a3b-aaaa-4bbb-8ccc-ddddeeeeffff';
const SEED_USER = '10000000-0000-0000-0000-000000000001';

const b64 = (obj: unknown) => Buffer.from(JSON.stringify(obj)).toString('base64url');
const token = (claims: Record<string, unknown>) =>
  `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(claims)}.sig`;
const userToken = token({
  user_id: 42,
  tenant_id: TENANT,
  tenant_user_id: USER,
  role: 'F2',
  token_type: 'access',
  exp: Math.floor(Date.now() / 1000) + 3600
});

// wallet-svc / notification-svc envelope: {status_code, message, data}
const envelope = (data: unknown) =>
  new Response(JSON.stringify({ status_code: 200, message: 'ok', data }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });

function request(bearer?: string) {
  return new NextRequest('http://localhost:3000/api/notifications', {
    headers: bearer ? { authorization: `Bearer ${bearer}` } : {}
  });
}

describe('/api/notifications aggregator', () => {
  const origFetch = globalThis.fetch;
  let urls: string[] = [];

  afterEach(() => {
    globalThis.fetch = origFetch;
  });

  function mockUpstreams() {
    urls = [];
    globalThis.fetch = mock(async (input: string | URL | Request) => {
      const url = input.toString();
      urls.push(url);
      if (url.includes('/api/v1/notifications')) {
        return envelope([
          {
            id: '0b8a6c1e-0000-4000-8000-000000000001',
            tenant_id: TENANT,
            tenant_user_id: USER,
            topic: 'withdrawals-status-updated',
            title: 'Cập nhật rút tiền',
            message: 'WD đã xác nhận',
            channel: 'IN_APP',
            metadata: { kind: 'withdrawal' },
            status: 'READ',
            created_at: '2026-11-27T08:00:00Z'
          }
        ]);
      }
      if (url.includes('/wallet/withdrawals')) {
        return envelope([
          {
            id: 'w-failed',
            amount: '400',
            status: 'FAILED',
            created_at: '2026-11-26T08:00:00Z'
          },
          {
            id: 'w-review',
            amount: '50',
            status: 'NEEDS_REVIEW',
            created_at: '2026-11-25T08:00:00Z'
          },
          {
            id: 'w-ok',
            amount: '20',
            status: 'CONFIRMED',
            created_at: '2026-11-24T08:00:00Z'
          }
        ]);
      }
      if (url.includes('/wallet/trades/')) {
        return envelope([
          {
            ticket: '88812345',
            symbol: '',
            lots: '0',
            type: 'CLAWBACK',
            rebateUsd: '-56',
            status: 'PROCESSED',
            closeTime: '2026-11-23T08:00:00Z',
            tradingAccountNumber: '51234567'
          },
          {
            ticket: '88812401',
            symbol: 'XAUUSD',
            lots: '1.5',
            type: 'TRADE',
            rebateUsd: '28',
            status: 'PROCESSED',
            closeTime: '2026-11-22T08:00:00Z',
            tradingAccountNumber: '51234567'
          }
        ]);
      }
      return new Response('{}', { status: 404 });
    }) as unknown as typeof fetch;
  }

  it('rejects requests without an access token', async () => {
    mockUpstreams();
    const res = await GET(request());
    expect(res.status).toBe(401);
    expect(urls).toEqual([]);
  });

  it('scopes wallet calls to the caller ids from the token, never the seed user', async () => {
    mockUpstreams();
    const res = await GET(request(userToken));
    expect(res.status).toBe(200);

    const tradesUrl = urls.find((u) => u.includes('/wallet/trades/'));
    expect(tradesUrl).toContain(`/api/v1/wallet/trades/${TENANT}/${USER}`);
    expect(urls.some((u) => u.includes(SEED_USER))).toBe(false);
    expect(urls.find((u) => u.includes('/wallet/withdrawals'))).not.toContain('tenantId=');
  });

  it('maps withdrawal statuses and trade types from real payloads', async () => {
    mockUpstreams();
    const json = await (await GET(request(userToken))).json();
    const items: InAppNotification[] = json.data.notifications;
    const byId = new Map(items.map((n) => [n.id, n]));

    expect(byId.get('wd-w-failed-FAILED')?.title).toBe('Lệnh rút 400.00 USDT thất bại');
    expect(byId.get('wd-w-failed-FAILED')?.body).toContain('hoàn lại vào số dư khả dụng');
    expect(byId.get('wd-w-review-NEEDS_REVIEW')?.title).toContain('đang được kiểm tra');
    expect(byId.get('wd-w-ok-CONFIRMED')?.title).toBe('Rút 20.00 USDT thành công');

    // wallet-svc sends its own notice for a recall
    expect(byId.has('trade-CLAWBACK-88812345')).toBe(false);
    expect(byId.get('trade-TRADE-88812401')).toMatchObject({
      kind: 'commission',
      title: 'Hoa hồng +28.00 USD'
    });

    const persisted = byId.get('0b8a6c1e-0000-4000-8000-000000000001');
    expect(persisted).toMatchObject({
      kind: 'withdrawal',
      status: 'read',
      body: 'WD đã xác nhận'
    });

    // Newest first
    expect(items[0].id).toBe('0b8a6c1e-0000-4000-8000-000000000001');
    expect(json.data.unreadCount).toBe(4);
  });

  it('returns an empty inbox when every upstream is empty', async () => {
    globalThis.fetch = mock(async () => envelope([])) as unknown as typeof fetch;
    const json = await (await GET(request(userToken))).json();
    expect(json.data).toEqual({ notifications: [], total: 0, unreadCount: 0 });
  });
});
