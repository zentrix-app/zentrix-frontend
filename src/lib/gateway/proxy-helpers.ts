import { NextRequest, NextResponse } from 'next/server';
import { ServiceConfig } from './constants';
import { errorResponse, successResponse, type FieldError } from './response';
import { AUTH_COOKIES } from '@/lib/auth';

const FORWARDED_HEADERS = ['content-type', 'x-broker-slug', 'x-signature', 'x-timestamp'];
const BODYLESS_METHODS = new Set(['GET', 'HEAD']);
const RAW_FORBIDDEN_TOKENS = ['..', '%2e', '/', '\\'];
const DECODED_FORBIDDEN_TOKENS = ['..', '/', '\\'];
const JSON_CONTENT_TYPE = 'application/json';
const DEFAULT_CONTENT_TYPE = 'text/plain';
const DEFAULT_PROXY_ERROR = 'Gateway Proxy connection error';

interface UpstreamPayload {
  success?: unknown;
  data?: unknown;
  message?: string;
  error?: string;
  code?: string;
  errors?: FieldError[];
  pagination?: unknown;
}

type JsonBody = UpstreamPayload | null;

const includesAny = (value: string, tokens: string[]): boolean =>
  tokens.some((token) => value.includes(token));

function isUnsafeSegment(segment: string): boolean {
  if (includesAny(segment.toLowerCase(), RAW_FORBIDDEN_TOKENS)) return true;
  try {
    return includesAny(decodeURIComponent(segment).toLowerCase(), DECODED_FORBIDDEN_TOKENS);
  } catch {
    return true;
  }
}

export const hasUnsafePath = (path?: string[]): boolean => !!path && path.some(isUnsafeSegment);

export function buildTargetUrl(config: ServiceConfig, path: string[] | undefined, query: string) {
  const pathStr = path ? path.join('/') : '';
  return `${config.baseUrl}${config.prefix ?? ''}${pathStr ? `/${pathStr}` : ''}${
    query ? `?${query}` : ''
  }`;
}

export function buildUpstreamHeaders(req: NextRequest, config: ServiceConfig): Headers {
  const headers = new Headers();
  for (const key of FORWARDED_HEADERS) {
    const value = req.headers.get(key);
    if (value) headers.set(key, value);
  }

  const accessToken =
    req.cookies.get(AUTH_COOKIES.ACCESS_TOKEN)?.value ||
    req.headers.get('authorization')?.replace('Bearer ', '');
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);

  if (config.apiKeyHeader && config.apiKey) headers.set(config.apiKeyHeader, config.apiKey);
  return headers;
}

export const methodHasBody = (method: string): boolean => !BODYLESS_METHODS.has(method);

export async function readRequestBody(req: NextRequest): Promise<string | undefined> {
  try {
    return (await req.text()) || undefined;
  } catch {
    return undefined;
  }
}

function toPassthroughResponse(text: string, status: number, contentType: string): NextResponse {
  return new NextResponse(text, {
    status,
    headers: { 'Content-Type': contentType || DEFAULT_CONTENT_TYPE }
  });
}

function toUpstreamErrorResponse(json: JsonBody, status: number): NextResponse {
  if (json && typeof json === 'object' && 'success' in json) {
    return NextResponse.json(json, { status });
  }
  const message = json?.message || json?.error || `Upstream service returned status ${status}`;
  return errorResponse(message, status, json?.code, json?.errors);
}

function toSuccessResponse(json: JsonBody, status: number): NextResponse {
  if (json && typeof json === 'object') {
    if ('success' in json) return NextResponse.json(json, { status });
    if ('data' in json && ('code' in json || 'status_code' in json)) {
      return NextResponse.json(
        {
          success: true,
          data: json.data,
          message: json.message,
          ...(json.pagination !== undefined ? { pagination: json.pagination } : {})
        },
        { status }
      );
    }
  }
  return successResponse(json, status);
}

export async function mapUpstreamResponse(upstream: Response): Promise<NextResponse> {
  const contentType = upstream.headers.get('content-type') ?? '';
  if (!contentType.includes(JSON_CONTENT_TYPE)) {
    return toPassthroughResponse(await upstream.text(), upstream.status, contentType);
  }
  const json: JsonBody = await upstream.json().catch(() => null);
  return upstream.ok
    ? toSuccessResponse(json, upstream.status)
    : toUpstreamErrorResponse(json, upstream.status);
}

export const toGatewayErrorResponse = (err: unknown): NextResponse =>
  errorResponse(err instanceof Error ? err.message : DEFAULT_PROXY_ERROR, 502, 'BAD_GATEWAY');
