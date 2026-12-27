import { afterEach, describe, expect, it, mock } from 'bun:test';
import { BaseService } from '@/lib/services/base.service';

const BACKEND = 'https://backend.test';
const DEDICATED = 'https://dedicated.test';

const GATEWAY_URL_KEYS = [
  'AUTH_SERVICE_URL',
  'ANALYTICS_SERVICE_URL',
  'WALLET_SERVICE_URL',
  'PAYOUT_SERVICE_URL',
  'NOTIFICATION_SERVICE_URL',
  'AI_SERVICE_URL',
  'COMPLIANCE_SERVICE_URL'
];

/** The gateway reads its URLs once on import, so each environment needs its own process. */
function gatewayBaseUrls(env: Record<string, string>): Record<string, string> {
  const script = `
    const { SERVICE_CONFIGS } = await import('./src/lib/gateway/constants.ts');
    console.log(JSON.stringify(Object.fromEntries(
      Object.entries(SERVICE_CONFIGS).map(([name, config]) => [name, config.baseUrl])
    )));`;
  const { stdout, stderr, exitCode } = Bun.spawnSync([process.execPath, '-e', script], {
    env: { ...process.env, ...env }
  });
  if (exitCode !== 0) throw new Error(stderr.toString());
  return JSON.parse(stdout.toString());
}

const emptyKeys = Object.fromEntries(GATEWAY_URL_KEYS.map((key) => [key, '']));

describe('gateway service URLs', () => {
  it('sends every service with an empty URL to the backend, as .env.example promises', () => {
    const urls = gatewayBaseUrls({ ...emptyKeys, BACKEND_API_URL: BACKEND });
    expect(Object.keys(urls).length).toBeGreaterThan(0);
    expect(new Set(Object.values(urls))).toEqual(new Set([BACKEND]));
  });

  it('keeps a URL that is set, for that service only', () => {
    const urls = gatewayBaseUrls({
      ...emptyKeys,
      BACKEND_API_URL: BACKEND,
      COMPLIANCE_SERVICE_URL: DEDICATED
    });
    expect(urls).toMatchObject({ KYC: DEDICATED, SUPPORT: DEDICATED, WALLET: BACKEND });
  });
});

class WalletProbe extends BaseService {
  constructor() {
    super('/api/wallet');
  }
  load() {
    return this.get('/balance');
  }
}

function restoreEnv(key: string, value: string | undefined): void {
  if (value === undefined) delete process.env[key];
  else process.env[key] = value;
}

describe('server-side requests', () => {
  const saved = {
    fetch: globalThis.fetch,
    window: globalThis.window,
    backend: process.env.BACKEND_API_URL,
    wallet: process.env.WALLET_SERVICE_URL
  };

  afterEach(() => {
    globalThis.fetch = saved.fetch;
    if (saved.window !== undefined) globalThis.window = saved.window;
    restoreEnv('BACKEND_API_URL', saved.backend);
    restoreEnv('WALLET_SERVICE_URL', saved.wallet);
  });

  it.each([
    ['', BACKEND],
    [DEDICATED, DEDICATED]
  ])('with WALLET_SERVICE_URL="%s" go to %s', async (walletUrl, expected) => {
    let requested = '';
    globalThis.fetch = mock(async (url: string | URL | Request) => {
      requested = url.toString();
      return Response.json({ success: true, data: {} });
    }) as unknown as typeof fetch;
    // Other test files may register a DOM; a page rendered on the server has no window
    delete (globalThis as { window?: unknown }).window;
    process.env.BACKEND_API_URL = BACKEND;
    process.env.WALLET_SERVICE_URL = walletUrl;

    await new WalletProbe().load();
    expect(requested).toBe(`${expected}/api/v1/wallet/balance`);
  });
});
