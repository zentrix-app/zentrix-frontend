import { NextRequest, NextResponse } from 'next/server';
import { ServiceConfig } from './constants';
import { errorResponse, successResponse } from './response';
import { AUTH_COOKIES } from '@/lib/auth';

const FORWARDED_HEADERS = ['content-type', 'x-broker-slug', 'x-signature', 'x-timestamp'];

let cachedDevAdminToken: { token: string; exp: number } | null = null;

// Dev-only auto auth; NODE_ENV is inlined at build time so production bundles drop it
export function isDevAutoAuthEnabled(): boolean {
  if (process.env.NODE_ENV === 'production') return false;
  return process.env.ENABLE_DEV_AUTO_AUTH === 'true';
}

// Local admin without TOTP: only works where auth-svc allows a missing admin TOTP secret
async function getDevAdminToken(): Promise<string | null> {
  if (!isDevAutoAuthEnabled()) return null;
  const now = Math.floor(Date.now() / 1000);
  if (cachedDevAdminToken && cachedDevAdminToken.exp > now + 60) {
    return cachedDevAdminToken.token;
  }
  const password = process.env.SIM_ADMIN_PASSWORD;
  if (!password) {
    return null;
  }
  try {
    const authUrl =
      process.env.AUTH_SERVICE_URL ?? process.env.BACKEND_API_URL ?? 'http://localhost:8080';
    const res = await fetch(`${authUrl}/api/v1/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@sim.local',
        password
      })
    });
    if (!res.ok) return null;
    const json = await res.json();
    const token = json?.data?.access_token;
    if (token) {
      cachedDevAdminToken = { token, exp: now + 3000 };
      return token;
    }
  } catch {
    // Dev login fallback failure is non-fatal
  }
  return null;
}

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

    const params = context?.params ? await context.params : undefined;
    const path = params?.path;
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

    // Inject Auth JWT (from Cookie zentrix_access_token or Authorization Header)
    let accessToken =
      req.cookies.get(AUTH_COOKIES.ACCESS_TOKEN)?.value ||
      req.headers.get('authorization')?.replace('Bearer ', '');

    if (!accessToken && isDevAutoAuthEnabled()) {
      const devToken = await getDevAdminToken();
      if (devToken) accessToken = devToken;
    }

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
      if (json && typeof json === 'object') {
        if ('success' in json) {
          return NextResponse.json(json, { status: upstream.status });
        }
        if ('data' in json && ('code' in json || 'status_code' in json)) {
          return NextResponse.json(
            {
              success: true,
              data: json.data,
              message: json.message
            },
            { status: upstream.status }
          );
        }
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
