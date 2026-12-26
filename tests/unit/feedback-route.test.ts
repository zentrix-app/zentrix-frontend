import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test';
import { NextRequest } from 'next/server';
import { POST } from '@/app/api/feedback/route';
import { AUTH_COOKIES } from '@/lib/auth/constants';
import { FEEDBACK_MESSAGE_MAX_LENGTH } from '@/features/feedback/constants';

const b64url = (v: unknown) => Buffer.from(JSON.stringify(v)).toString('base64url');
const jwt = (expOffset: number) =>
  `${b64url({ alg: 'RS256' })}.${b64url({
    user_id: 7,
    role: 'F1',
    tenant_id: 't-1',
    exp: Math.floor(Date.now() / 1000) + expOffset
  })}.sig`;

const VALID = {
  kind: 'bug',
  message: 'Balance is wrong\nping @octocat about #12 <img src=x>',
  pagePath: '/dashboard/wallet',
  viewport: '1280x800'
};
const ENV = {
  FEEDBACK_ENABLED: 'true',
  GITHUB_FEEDBACK_TOKEN: 'test-token',
  GITHUB_FEEDBACK_REPO: 'acme/app',
  APP_COMMIT_SHA: 'a'.repeat(40)
};

const submit = (body: unknown, token: string | null = jwt(3600)) =>
  POST(
    new NextRequest('http://localhost:3000/api/feedback', {
      method: 'POST',
      headers: token ? { cookie: `${AUTH_COOKIES.ACCESS_TOKEN}=${token}` } : {},
      body: typeof body === 'string' ? body : JSON.stringify(body)
    })
  );

describe('POST /api/feedback', () => {
  const originalFetch = globalThis.fetch;
  const originalEnv = Object.fromEntries(Object.keys(ENV).map((key) => [key, process.env[key]]));
  let githubRequests: { url: string; init?: RequestInit }[];

  function stubFetch({ meStatus = 200, githubStatus = 201 } = {}) {
    globalThis.fetch = mock(async (url: string | URL | Request, init?: RequestInit) => {
      if (String(url).startsWith('https://api.github.com/')) {
        githubRequests.push({ url: String(url), init });
        return Response.json({ number: 42 }, { status: githubStatus });
      }
      return Response.json({ data: { email: 'a@b.c' } }, { status: meStatus });
    }) as unknown as typeof fetch;
  }

  beforeEach(() => {
    githubRequests = [];
    Object.assign(process.env, ENV);
    stubFetch();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  it('creates a labelled issue and neutralizes mentions, issue links and HTML', async () => {
    const res = await submit(VALID);
    expect(res.status).toBe(201);
    expect((await res.json()).data).toEqual({ issueNumber: 42 });

    expect(githubRequests[0]!.url).toBe('https://api.github.com/repos/acme/app/issues');
    const issue = JSON.parse(String(githubRequests[0]!.init?.body));
    expect(issue.title).toBe('[Bug] Balance is wrong');
    expect(issue.labels).toEqual(['feedback', 'bug']);
    expect(issue.body).not.toContain('@octocat');
    expect(issue.body).not.toContain('#12');
    expect(issue.body).not.toContain('<img');
    expect(issue.body).toContain('`/dashboard/wallet`');
    expect(issue.body).toEndWith(`- **Commit:** ${ENV.APP_COMMIT_SHA}`);
  });

  it('reports the picked element and refuses a malformed one', async () => {
    const element = {
      type: 'button',
      selector: 'section[aria-label="Wallet"] > button:nth-of-type(1)',
      position: '10,-20 80x32',
      label: { text: 'With`draw', key: 'wallet.withdraw' }
    };
    expect((await submit({ ...VALID, element })).status).toBe(201);
    const { body } = JSON.parse(String(githubRequests[0]!.init?.body));
    expect(body).toContain('- **Element:** button `With draw` (`wallet.withdraw`)');
    expect(body).toContain(`- **Selector:** \`${element.selector}\``);
    expect(body).not.toContain('**Section:**');

    for (const patch of [
      { type: 'script' },
      { position: 'here' },
      { selector: 'a'.repeat(1001) }
    ]) {
      expect((await submit({ ...VALID, element: { ...element, ...patch } })).status).toBe(400);
    }
  });

  it('is hidden when the environment does not enable it', async () => {
    delete process.env.FEEDBACK_ENABLED;
    expect((await submit(VALID)).status).toBe(404);
    expect(githubRequests).toHaveLength(0);
  });

  it('never reaches GitHub with a missing, expired or backend-rejected token', async () => {
    expect((await submit(VALID, null)).status).toBe(401);
    expect((await submit(VALID, jwt(-10))).status).toBe(401);
    for (const [meStatus, expected] of [
      [401, 401],
      [403, 403],
      [500, 503]
    ]) {
      stubFetch({ meStatus });
      expect((await submit(VALID)).status).toBe(expected!);
    }
    expect(githubRequests).toHaveLength(0);
  });

  it('rejects malformed, blank and oversized feedback', async () => {
    const tooLong = 'a'.repeat(FEEDBACK_MESSAGE_MAX_LENGTH + 1);
    for (const body of [
      'not json',
      { ...VALID, message: '  \n ' },
      { ...VALID, message: tooLong },
      { ...VALID, kind: 'other' }
    ]) {
      expect((await submit(body)).status).toBe(400);
    }
    expect(githubRequests).toHaveLength(0);
  });

  it('reports missing configuration and GitHub failures without leaking the token', async () => {
    stubFetch({ githubStatus: 401 });
    const failed = await submit(VALID);
    expect(failed.status).toBe(502);
    expect(await failed.text()).not.toContain(ENV.GITHUB_FEEDBACK_TOKEN);

    delete process.env.GITHUB_FEEDBACK_TOKEN;
    expect((await submit(VALID)).status).toBe(503);
  });
});
