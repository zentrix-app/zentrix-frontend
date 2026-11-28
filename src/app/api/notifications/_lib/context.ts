import type { NextRequest } from 'next/server';
import { AUTH_COOKIES, decodeTokenClaims } from '@/lib/auth';
import { ACTIVE_TENANT } from '@/config/tenant';

const FALLBACK_USER_ID = '10000000-0000-0000-0000-000000000001';
const BEARER_PREFIX = 'Bearer ';

export interface NotificationRequestContext {
  headers: Record<string, string>;
  tenantId: string;
  userId: string;
}

export function extractToken(req: NextRequest): string | undefined {
  const authHeader = req.headers.get('authorization');
  return (
    req.cookies.get(AUTH_COOKIES.ACCESS_TOKEN)?.value ||
    (authHeader?.startsWith(BEARER_PREFIX) ? authHeader.slice(BEARER_PREFIX.length) : undefined)
  );
}

export function buildUpstreamHeaders(token?: string): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `${BEARER_PREFIX}${token}` } : {})
  };
}

export function resolveNotificationContext(req: NextRequest): NotificationRequestContext {
  const token = extractToken(req);
  const claims = token ? decodeTokenClaims(token) : null;
  return {
    headers: buildUpstreamHeaders(token),
    tenantId: claims?.tenant_id || ACTIVE_TENANT.id,
    userId: claims?.tenant_user_id || claims?.sub || FALLBACK_USER_ID
  };
}
