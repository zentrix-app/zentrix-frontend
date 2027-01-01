import type { NextRequest, NextResponse } from 'next/server';
import { errorResponse } from './response';
import { tenantHostOf } from './tenant-host';

const SAFE_METHODS: ReadonlySet<string> = new Set(['GET', 'HEAD', 'OPTIONS']);
const LOOPBACK_HOSTS: ReadonlySet<string> = new Set(['localhost', '127.0.0.1', '[::1]']);
const SAME_ORIGIN = 'same-origin';
const JSON_MEDIA_TYPE = 'application/json';
export const MULTIPART_MEDIA_TYPE = 'multipart/form-data';
// The only route that takes files: three photos of at most 5 MB each plus the text fields
const UPLOAD_PATH = '/api/kyc';
const MAX_UPLOAD_BYTES = 17 * 1024 * 1024;

const isProduction = () => process.env.NODE_ENV === 'production';

function parseOrigin(value: string | null | undefined): URL | null {
  try {
    return value ? new URL(value) : null;
  } catch {
    return null;
  }
}

/** Public origin from configuration only; the Host header is chosen by the client. */
export function configuredAppOrigin(): string | null {
  return parseOrigin(process.env.APP_ORIGIN || process.env.NEXT_PUBLIC_APP_URL)?.origin ?? null;
}

/**
 * Whether the origin is the address this request came in on. Brokers' addresses are same-site, so one
 * must never pass for another. Outside production any loopback origin passes, so local ports need no setup.
 */
export function isAppOrigin(origin: string, req: NextRequest): boolean {
  const expected = tenantHostOf(req.headers)?.origin ?? configuredAppOrigin();
  if (origin === expected) return true;
  return !isProduction() && LOOPBACK_HOSTS.has(parseOrigin(origin)?.hostname ?? '');
}

function isSameOriginRequest(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  return origin === null
    ? req.headers.get('sec-fetch-site') === SAME_ORIGIN
    : isAppOrigin(origin, req);
}

export const mediaTypeOf = (req: NextRequest): string | null =>
  req.headers.get('content-type')?.split(';')[0].trim().toLowerCase() ?? null;

const isUpload = (req: NextRequest): boolean =>
  req.method === 'POST' &&
  req.nextUrl.pathname === UPLOAD_PATH &&
  mediaTypeOf(req) === MULTIPART_MEDIA_TYPE;

// Requests without a body (logout, refresh) carry no content type
function hasOnlyJsonBody(req: NextRequest): boolean {
  const mediaType = mediaTypeOf(req);
  if (mediaType !== null) return mediaType === JSON_MEDIA_TYPE;
  const length = req.headers.get('content-length');
  return !req.headers.has('transfer-encoding') && (length === null || length === '0');
}

/** Refuses a state-changing request that this app's own pages did not send; null means allowed. */
export function rejectForeignRequest(req: NextRequest): NextResponse | null {
  if (SAFE_METHODS.has(req.method)) return null;
  if (isProduction() && !configuredAppOrigin()) {
    return errorResponse('APP_ORIGIN is not configured', 503, 'APP_ORIGIN_NOT_CONFIGURED');
  }
  if (!isSameOriginRequest(req)) {
    return errorResponse('Cross-origin request refused', 403, 'CROSS_ORIGIN_REFUSED');
  }
  if (isUpload(req)) {
    return Number(req.headers.get('content-length')) > MAX_UPLOAD_BYTES
      ? errorResponse('The upload is too large', 413, 'PAYLOAD_TOO_LARGE')
      : null;
  }
  if (!hasOnlyJsonBody(req)) {
    return errorResponse('Only JSON bodies are accepted', 415, 'UNSUPPORTED_MEDIA_TYPE');
  }
  return null;
}
