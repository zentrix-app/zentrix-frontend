import { describe, expect, it, mock, afterEach } from 'bun:test';
import { NextRequest } from 'next/server';
import { GET } from '@/app/api/stream/[...path]/route';
import { SERVICE_CONFIGS } from '@/lib/gateway/constants';

function makeContext(path: string[]) {
  return { params: Promise.resolve({ path }) };
}

describe('Stream Gateway Route (/api/stream/[...path])', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  describe('Path Sanitization & Traversal Prevention', () => {
    it('rejects path containing relative traversal ".."', async () => {
      const req = new NextRequest('http://localhost:3000/api/stream/..');
      const res = await GET(req, makeContext(['..']));
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error.message).toContain('Invalid path segment');
    });

    it('rejects path containing URL-encoded traversal "%2e"', async () => {
      const req = new NextRequest('http://localhost:3000/api/stream/%2e%2e');
      const res = await GET(req, makeContext(['%2e%2e']));
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error.message).toContain('Invalid path segment');
    });

    it('rejects path containing slashes or backslashes', async () => {
      const req = new NextRequest('http://localhost:3000/api/stream/events/foo\\bar');
      const res = await GET(req, makeContext(['events', 'foo\\bar']));
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error.message).toContain('Invalid path segment');
    });
  });

  describe('Service Configuration Guard', () => {
    it('returns 503 if stream service is not configured', async () => {
      const originalBase = SERVICE_CONFIGS.STREAM.baseUrl;
      SERVICE_CONFIGS.STREAM.baseUrl = '';

      try {
        const req = new NextRequest('http://localhost:3000/api/stream/events');
        const res = await GET(req, makeContext(['events']));
        expect(res.status).toBe(503);
        const json = await res.json();
        expect(json.error.code).toBe('SERVICE_UNAVAILABLE');
      } finally {
        SERVICE_CONFIGS.STREAM.baseUrl = originalBase;
      }
    });
  });

  describe('SSE Stream Forwarding and Headers', () => {
    it('forwards request to upstream with SSE headers and token', async () => {
      let capturedUrl = '';
      let capturedHeaders: Headers | undefined;

      const streamContent = new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('data: {"type":"ping"}\n\n'));
          controller.close();
        }
      });

      globalThis.fetch = mock(async (url: string | URL | Request, init?: RequestInit) => {
        capturedUrl = String(url);
        capturedHeaders = new Headers(init?.headers);
        return new Response(streamContent, {
          status: 200,
          headers: { 'Content-Type': 'text/event-stream' }
        });
      }) as unknown as typeof fetch;

      const req = new NextRequest('http://localhost:3000/api/stream/notifications?foo=bar', {
        headers: {
          cookie: 'zentrix_access_token=test_jwt_stream_token'
        }
      });

      const res = await GET(req, makeContext(['notifications']));
      expect(res.status).toBe(200);
      expect(res.headers.get('Content-Type')).toBe('text/event-stream');
      expect(res.headers.get('Cache-Control')).toBe('no-cache, no-transform');
      expect(capturedUrl).toContain('/api/v1/stream/notifications?foo=bar');
      expect(capturedHeaders?.get('Accept')).toBe('text/event-stream');
      expect(capturedHeaders?.get('Authorization')).toBe('Bearer test_jwt_stream_token');

      // Consume stream
      const text = await res.text();
      expect(text).toContain('data: {"type":"ping"}');
    });

    it('returns upstream error status when upstream fails', async () => {
      globalThis.fetch = mock(async () => {
        return new Response('Not found', { status: 404 });
      }) as unknown as typeof fetch;

      const req = new NextRequest('http://localhost:3000/api/stream/unknown');
      const res = await GET(req, makeContext(['unknown']));
      expect(res.status).toBe(404);
      const json = await res.json();
      expect(json.error.message).toContain('failed with status 404');
    });
  });
});
