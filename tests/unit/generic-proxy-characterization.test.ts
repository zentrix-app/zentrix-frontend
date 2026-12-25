import { afterEach, describe, expect, it, mock } from 'bun:test';
import { NextRequest } from 'next/server';
import { createProxyHandler } from '@/lib/gateway/generic-proxy';
import type { ServiceConfig } from '@/lib/gateway/constants';

const BASE_CONFIG: ServiceConfig = {
  name: 'SVC',
  baseUrl: 'https://svc.internal',
  prefix: '/api/v1'
};

interface Captured {
  url: string;
  init?: RequestInit;
}

const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
});

function mockUpstream(res: Response | (() => Response | Promise<Response>)): Captured {
  const captured: Captured = { url: '' };
  globalThis.fetch = mock(async (url: string | URL | Request, init?: RequestInit) => {
    captured.url = url.toString();
    captured.init = init;
    return typeof res === 'function' ? res() : res;
  }) as unknown as typeof fetch;
  return captured;
}

const sentHeaders = (c: Captured): Headers => new Headers(c.init?.headers);

const jsonRes = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const call = (req: NextRequest, path: string[] | undefined, config: ServiceConfig = BASE_CONFIG) =>
  createProxyHandler(config)(req, { params: Promise.resolve({ path: path as string[] }) });

const get = (url = 'http://localhost/api/x', init?: ConstructorParameters<typeof NextRequest>[1]) =>
  new NextRequest(url, init);

describe('generic proxy: path validation', () => {
  it.each([['a%2fb'], ['a%5cb'], ['%zz'], ['a\\b'], ['%2E%2E'], ['x..y']])(
    'rejects segment %s with 400',
    async (seg) => {
      const res = await call(get(), [seg]);
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error).toEqual({
        message: 'Invalid path segment',
        status: 400,
        code: 'BAD_REQUEST'
      });
    }
  );

  it('rejects encoded segments and accepts plain ids', async () => {
    const captured = mockUpstream(jsonRes({ ok: 1 }));
    expect((await call(get(), ['a%20b'])).status).toBe(400);
    expect((await call(get(), ['wd-1_2.3~x'])).status).toBe(200);
    expect(captured.url).toBe('https://svc.internal/api/v1/wd-1_2.3~x');
  });
});

describe('generic proxy: request building', () => {
  it('builds target URL without path, prefix or query', async () => {
    const captured = mockUpstream(jsonRes({}));
    await call(get(), undefined, { name: 'S', baseUrl: 'https://svc.internal' });
    expect(captured.url).toBe('https://svc.internal');
  });

  it('tolerates missing context params', async () => {
    const captured = mockUpstream(jsonRes({}));
    const res = await createProxyHandler(BASE_CONFIG)(
      get(),
      undefined as unknown as Parameters<ReturnType<typeof createProxyHandler>>[1]
    );
    expect(res.status).toBe(200);
    expect(captured.url).toBe('https://svc.internal/api/v1');
  });

  it('forwards allow-listed headers only and prefers cookie token', async () => {
    const captured = mockUpstream(jsonRes({}));
    await call(
      get('http://localhost/api/x?q=1&z=2', {
        headers: {
          'content-type': 'application/json',
          'x-broker-slug': 'b',
          'x-signature': 's',
          'x-timestamp': 't',
          'x-other': 'no',
          authorization: 'Bearer header-token',
          cookie: 'zentrix_access_token=cookie-token'
        }
      }),
      ['p', 'q']
    );
    const headers = captured.init?.headers as Headers;
    expect(captured.url).toBe('https://svc.internal/api/v1/p/q?q=1&z=2');
    expect(headers.get('content-type')).toBe('application/json');
    expect(headers.get('x-broker-slug')).toBe('b');
    expect(headers.get('x-signature')).toBe('s');
    expect(headers.get('x-timestamp')).toBe('t');
    expect(headers.get('x-other')).toBeNull();
    expect(headers.get('authorization')).toBe('Bearer cookie-token');
  });

  it('falls back to the Authorization header, stripping Bearer', async () => {
    const captured = mockUpstream(jsonRes({}));
    await call(get('http://localhost/api/x', { headers: { authorization: 'Bearer abc' } }), ['p']);
    expect(sentHeaders(captured).get('authorization')).toBe('Bearer abc');
  });

  it('sends no Authorization without token', async () => {
    const captured = mockUpstream(jsonRes({}));
    await call(get(), ['p']);
    expect(sentHeaders(captured).get('authorization')).toBeNull();
  });

  it('injects the API key only when header and key are both defined', async () => {
    const captured = mockUpstream(jsonRes({}));
    await call(get(), ['p'], { ...BASE_CONFIG, apiKeyHeader: 'X-Key', apiKey: 'k' });
    expect(sentHeaders(captured).get('x-key')).toBe('k');

    await call(get(), ['p'], { ...BASE_CONFIG, apiKeyHeader: 'X-Key' });
    expect(sentHeaders(captured).get('x-key')).toBeNull();
  });

  it('forwards text body with duplex for POST and omits for GET', async () => {
    const captured = mockUpstream(jsonRes({}));
    await call(
      get('http://localhost/api/x', {
        method: 'POST',
        body: '{"a":1}',
        headers: { origin: 'http://localhost:3000', 'content-type': 'application/json' }
      }),
      ['p']
    );
    expect(captured.init?.method).toBe('POST');
    expect(captured.init?.body).toBe('{"a":1}');
    expect((captured.init as { duplex?: string }).duplex).toBe('half');

    await call(
      get('http://localhost/api/x', {
        method: 'POST',
        headers: { origin: 'http://localhost:3000' }
      }),
      ['p']
    );
    expect(captured.init?.body).toBeUndefined();
    expect((captured.init as { duplex?: string }).duplex).toBe('half');

    await call(get(), ['p']);
    expect(captured.init?.body).toBeUndefined();
    expect('duplex' in (captured.init ?? {})).toBe(false);
  });
});

describe('generic proxy: response mapping', () => {
  it('passes non-JSON through with content type', async () => {
    mockUpstream(
      new Response('<b>hi</b>', { status: 201, headers: { 'Content-Type': 'text/html' } })
    );
    const res = await call(get(), ['p']);
    expect(res.status).toBe(201);
    expect(res.headers.get('content-type')).toBe('text/html');
    expect(await res.text()).toBe('<b>hi</b>');
  });

  it('defaults non-JSON content type to text/plain', async () => {
    mockUpstream(new Response(null, { status: 204 }));
    const res = await call(get(), ['p']);
    expect(res.status).toBe(204);
    expect(res.headers.get('content-type')).toBe('text/plain');
  });

  it('wraps invalid JSON body as success null', async () => {
    mockUpstream(
      new Response('not-json', { status: 200, headers: { 'Content-Type': 'application/json' } })
    );
    const res = await call(get(), ['p']);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, data: null });
  });

  it('passes through upstream errors already carrying success', async () => {
    mockUpstream(jsonRes({ success: false, error: { message: 'x' } }, 422));
    const res = await call(get(), ['p']);
    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({ success: false, error: { message: 'x' } });
  });

  it('maps upstream errors using message, code and errors', async () => {
    mockUpstream(
      jsonRes({ message: 'bad', code: 'E1', errors: [{ field: 'f', message: 'm' }] }, 400)
    );
    const res = await call(get(), ['p']);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      success: false,
      error: { message: 'bad', status: 400, code: 'E1', errors: [{ field: 'f', message: 'm' }] }
    });
  });

  it('falls back to error field, then generic message', async () => {
    mockUpstream(jsonRes({ error: 'boom' }, 500));
    expect((await (await call(get(), ['p'])).json()).error.message).toBe('boom');

    mockUpstream(
      new Response('oops', { status: 500, headers: { 'Content-Type': 'application/json' } })
    );
    const res = await call(get(), ['p']);
    expect(res.status).toBe(500);
    expect((await res.json()).error.message).toBe('Upstream service returned status 500');
  });

  it('passes through successful payloads that carry success', async () => {
    mockUpstream(jsonRes({ success: true, data: [1], extra: 'k' }, 202));
    const res = await call(get(), ['p']);
    expect(res.status).toBe(202);
    expect(await res.json()).toEqual({ success: true, data: [1], extra: 'k' });
  });

  it('normalizes enveloped payloads with code or status_code', async () => {
    mockUpstream(jsonRes({ data: { a: 1 }, code: 0, message: 'ok', pagination: { p: 1 } }));
    expect(await (await call(get(), ['p'])).json()).toEqual({
      success: true,
      data: { a: 1 },
      message: 'ok',
      pagination: { p: 1 }
    });

    mockUpstream(jsonRes({ data: 5, status_code: 200 }));
    expect(await (await call(get(), ['p'])).json()).toEqual({ success: true, data: 5 });
  });

  it('wraps plain payloads, including arrays and data without code', async () => {
    mockUpstream(jsonRes({ data: 1 }));
    expect(await (await call(get(), ['p'])).json()).toEqual({ success: true, data: { data: 1 } });

    mockUpstream(jsonRes([1, 2]));
    expect(await (await call(get(), ['p'])).json()).toEqual({ success: true, data: [1, 2] });
  });

  it('returns 502 with error message or default on fetch failure', async () => {
    mockUpstream(() => {
      throw new Error('down');
    });
    const res = await call(get(), ['p']);
    expect(res.status).toBe(502);
    expect((await res.json()).error).toEqual({ message: 'down', status: 502, code: 'BAD_GATEWAY' });

    mockUpstream(() => Promise.reject('str'));
    expect((await (await call(get(), ['p'])).json()).error.message).toBe(
      'Gateway Proxy connection error'
    );
  });
});
