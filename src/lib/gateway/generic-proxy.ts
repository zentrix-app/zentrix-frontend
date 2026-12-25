import { NextRequest, NextResponse } from 'next/server';
import { ServiceConfig } from './constants';
import { rejectForeignRequest } from './request-guard';
import { buildTargetUrl } from './target-url';
import { errorResponse } from './response';
import {
  buildUpstreamHeaders,
  mapUpstreamResponse,
  methodHasBody,
  readRequestBody,
  toGatewayErrorResponse
} from './proxy-helpers';

export type ProxyRouteContext = {
  params: Promise<{ path?: string[] }>;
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

    const refused = rejectForeignRequest(req);
    if (refused) return refused;

    const params = context?.params ? await context.params : undefined;
    const targetUrl = buildTargetUrl(config, params?.path, req.nextUrl.searchParams.toString());
    if (!targetUrl) return errorResponse('Invalid path segment', 400, 'BAD_REQUEST');

    const hasBody = methodHasBody(req.method);
    const body = hasBody ? await readRequestBody(req) : undefined;

    try {
      const upstream = await fetch(targetUrl, {
        method: req.method,
        headers: buildUpstreamHeaders(req, config),
        body,
        // A redirect would send the service API key wherever it points
        redirect: 'manual',
        ...(hasBody && ({ duplex: 'half' } as RequestInit))
      });
      return await mapUpstreamResponse(upstream);
    } catch (err) {
      return toGatewayErrorResponse(err);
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
