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

    const { path } = await context.params;
    if (
      path &&
      path.some((seg) => {
        const raw = seg.toLowerCase();
        if (raw.includes('..') || raw.includes('%2e') || raw.includes('/') || raw.includes('\\')) {
          return true;
        }
        try {
          const decoded = decodeURIComponent(seg).toLowerCase();
          if (decoded.includes('..') || decoded.includes('/') || decoded.includes('\\')) {
            return true;
          }
        } catch {
          return true;
        }
        return false;
      })
    ) {
      return errorResponse('Invalid path segment', 400, 'BAD_REQUEST');
    }
    const pathStr = path ? path.join('/') : '';
    const searchParams = req.nextUrl.searchParams.toString();

    // Construct upstream backend target URL
    const prefix = config.prefix ? config.prefix : '';
    const targetUrl = `${config.baseUrl}${prefix}${pathStr ? `/${pathStr}` : ''}${
      searchParams ? `?${searchParams}` : ''
    }`;

    // Build forwarded headers
    const headers = new Headers();
    for (const key of FORWARDED_HEADERS) {
      const value = req.headers.get(key);
      if (value) headers.set(key, value);
    }

    // Contextual Token Resolution:
    // When called from /admin or for admin-only endpoints, prioritize zentrix_admin_access_token.
    // For user dashboard operations (/dashboard), prioritize zentrix_access_token to prevent cross-contamination.
    const referer = req.headers.get('referer') || '';
    const isAdminTarget =
      req.nextUrl.pathname.includes('/hot-wallet') ||
      req.nextUrl.pathname.includes('/confirm') ||
      req.nextUrl.pathname.includes('/fail') ||
      req.nextUrl.pathname.includes('/tree/f0') ||
      req.nextUrl.pathname.includes('/retry');
    const isAdminCaller = referer.includes('/admin') || isAdminTarget;

    const accessToken = isAdminCaller
      ? req.cookies.get('zentrix_admin_access_token')?.value ||
        req.cookies.get('zentrix_access_token')?.value ||
        req.headers.get('authorization')?.replace('Bearer ', '')
      : req.cookies.get('zentrix_access_token')?.value ||
        req.cookies.get('zentrix_admin_access_token')?.value ||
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
