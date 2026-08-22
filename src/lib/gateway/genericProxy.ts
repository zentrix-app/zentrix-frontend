import { NextRequest, NextResponse } from 'next/server';
import { ServiceConfig } from './constants';
import { errorResponse, successResponse } from './response';

const FORWARDED_HEADERS = ['content-type', 'x-broker-slug', 'x-signature', 'x-timestamp'];

export type ProxyRouteContext = {
  params: Promise<{ path: string[] }>;
};

export type ProxyRouteHandler = (
  req: NextRequest,
  context: ProxyRouteContext
) => Promise<NextResponse>;

/**
 * Creates a generic proxy handler function for a specific microservice configuration.
 */
export function createProxyHandler(config: ServiceConfig): ProxyRouteHandler {
  return async function proxyHandler(
    req: NextRequest,
    context: ProxyRouteContext
  ): Promise<NextResponse> {
    if (!config.baseUrl) {
      return errorResponse(`Service ${config.name} is not configured`, 503, 'SERVICE_UNAVAILABLE');
    }

    // Loop detection header check
    const hopCount = parseInt(req.headers.get('x-gateway-proxy-hop') || '0', 10);
    if (hopCount >= 3) {
      return errorResponse(
        'Proxy loop detected. Upstream URL may point to frontend gateway.',
        508,
        'LOOP_DETECTED'
      );
    }

    const { path } = await context.params;
    let pathStr = path ? path.join('/') : '';
    const searchParams = req.nextUrl.searchParams.toString();

    // Prevent duplicate /v1 or /api prefixes if pathStr already starts with them
    let prefix = config.prefix ? config.prefix : '';
    if (prefix.endsWith('/') && pathStr.startsWith('/')) {
      pathStr = pathStr.slice(1);
    }
    if (pathStr.startsWith('v1/') && prefix.includes('/v1')) {
      pathStr = pathStr.replace(/^v1\/?/, '');
    }

    // Construct upstream backend target URL
    const cleanBaseUrl = config.baseUrl.endsWith('/')
      ? config.baseUrl.slice(0, -1)
      : config.baseUrl;
    const cleanPrefix = prefix.startsWith('/') ? prefix : prefix ? `/${prefix}` : '';
    const cleanPath = pathStr ? (pathStr.startsWith('/') ? pathStr : `/${pathStr}`) : '';
    const targetUrl = `${cleanBaseUrl}${cleanPrefix}${cleanPath}${searchParams ? `?${searchParams}` : ''}`;

    // Build forwarded headers
    const headers = new Headers();
    headers.set('x-gateway-proxy-hop', String(hopCount + 1));
    for (const key of FORWARDED_HEADERS) {
      const value = req.headers.get(key);
      if (value) headers.set(key, value);
    }

    // Inject Auth JWT (from Cookie zentrix_access_token or Authorization Header)
    const accessToken =
      req.cookies.get('zentrix_access_token')?.value ||
      req.headers.get('authorization')?.replace('Bearer ', '');

    if (accessToken) {
      headers.set('Authorization', `Bearer ${accessToken}`);
    }

    // Inject Service API Key if defined
    if (config.apiKeyHeader && config.apiKey) {
      headers.set(config.apiKeyHeader, config.apiKey);
    }

    // Prepare body for non-GET/HEAD methods
    const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
    let body: BodyInit | undefined;
    if (hasBody) {
      try {
        const text = await req.text();
        if (text) body = text;
      } catch {
        // Body reading error fallback
      }
    }

    try {
      const upstream = await fetch(targetUrl, {
        method: req.method,
        headers,
        body,
        ...(hasBody && ({ duplex: 'half' } as RequestInit))
      });

      const contentType = upstream.headers.get('content-type') ?? '';

      // Non-JSON responses (e.g. raw text, html, blob) are passed through
      if (!contentType.includes('application/json')) {
        const text = await upstream.text();
        return new NextResponse(text, {
          status: upstream.status,
          headers: { 'Content-Type': contentType || 'text/plain' }
        });
      }

      const json = await upstream.json().catch(() => null);

      if (!upstream.ok) {
        const message =
          json?.message || json?.error || `Upstream service returned status ${upstream.status}`;
        return errorResponse(message, upstream.status, json?.code);
      }

      // Check if upstream already formatted response as { success: true/false, ... }
      if (json && typeof json === 'object' && 'success' in json) {
        return NextResponse.json(json, { status: upstream.status });
      }

      return successResponse(json, upstream.status);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gateway Proxy connection error';
      return errorResponse(message, 502, 'BAD_GATEWAY');
    }
  };
}

/**
 * Creates standardized Next.js App Router HTTP method handlers for a proxy handler.
 */
export function createRouteHandlers(handler: ProxyRouteHandler) {
  return {
    GET: handler,
    POST: handler,
    PUT: handler,
    PATCH: handler,
    DELETE: handler,
    OPTIONS: async () => new NextResponse(null, { status: 204 })
  };
}
