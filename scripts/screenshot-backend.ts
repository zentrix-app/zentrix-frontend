/** Fixture backend and session for PWA screenshots; no real account or service is involved. */

const TENANT_ID = 'screenshot-tenant';
const TENANT_USER_ID = 'screenshot-user';
const SESSION_TTL_SECONDS = 60 * 60;
const NOTIFICATIONS_PATH = '/api/v1/notifications';

const TRADES = [
  ['88812360', 'XAUUSD', 2.5, 25, '2026-01-15T09:42:00Z'],
  ['88812359', 'EURUSD', 1.2, 9.6, '2026-01-15T08:15:00Z'],
  ['88812358', 'BTCUSD', 0.4, -3.2, '2026-01-14T16:30:00Z'],
  ['88812357', 'GBPJPY', 3, 24, '2026-01-14T11:05:00Z'],
  ['88812356', 'XAUUSD', 1.8, 18, '2026-01-13T14:20:00Z'],
  ['88812355', 'USDJPY', 2, 16, '2026-01-13T07:55:00Z'],
  ['88812354', 'EURUSD', 0.9, 7.2, '2026-01-12T13:10:00Z'],
  ['88812353', 'XAUUSD', 1.5, 15, '2026-01-12T10:25:00Z']
].map(([ticket, symbol, lots, rebateUsd, closeTime]) => ({
  ticket,
  symbol,
  lots,
  rebateUsd,
  closeTime,
  type: Number(rebateUsd) < 0 ? 'CLAWBACK' : 'TRADE',
  status: 'PROCESSED',
  tradingAccountNumber: '51234567'
}));

const PROFILE = {
  name: 'Alex Nguyen',
  is_linked: true,
  linked_at: '2025-11-03T00:00:00Z',
  parent_referral_code: 'ZENTRIX',
  role: 'F2'
};

function resolveFixture(pathname: string): Record<string, unknown> {
  if (pathname.includes('/wallet/trades/')) {
    return {
      data: TRADES,
      pagination: {
        page: 1,
        page_size: 20,
        total_items: TRADES.length,
        total_pages: 1
      }
    };
  }
  if (pathname.endsWith('/auth/me')) return { data: PROFILE };
  if (pathname.startsWith(NOTIFICATIONS_PATH)) {
    return { data: { notifications: [], total: 0, unreadCount: 0 } };
  }
  return { data: [] };
}

export function startScreenshotBackend() {
  return Bun.serve({
    port: 0,
    fetch: (req) =>
      Response.json({ success: true, status_code: 200, ...resolveFixture(new URL(req.url).pathname) })
  });
}

/** Points every server-side service URL at the fixture backend. */
export function screenshotServerEnv(backendUrl: string): Record<string, string> {
  return {
    BACKEND_API_URL: backendUrl,
    AUTH_SERVICE_URL: backendUrl,
    WALLET_SERVICE_URL: backendUrl,
    PAYOUT_SERVICE_URL: backendUrl,
    ANALYTICS_SERVICE_URL: backendUrl,
    NOTIFICATION_SERVICE_URL: backendUrl,
    AI_SERVICE_URL: backendUrl
  };
}

/** Structurally valid but unsigned session; only the fixture backend accepts it. */
export function createScreenshotToken(): string {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const claims = {
    sub: TENANT_USER_ID,
    user_id: 1,
    tenant_id: TENANT_ID,
    tenant_user_id: TENANT_USER_ID,
    role: 'F2',
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS
  };
  return [encode({ alg: 'HS256', typ: 'JWT' }), encode(claims), 'screenshot'].join('.');
}
