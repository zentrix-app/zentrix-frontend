import type { NextRequest } from 'next/server';
import { AUTH_COOKIES, decodeTokenClaims } from '@/lib/auth';
import { isTokenExpired } from '@/lib/auth/jwt';

const BEARER_PREFIX = 'Bearer ';

export interface NotificationRequestContext {
  headers: Record<string, string>;
  // Absent when the token carries no tenant membership
  tenantId?: string;
  userId?: string;
  role?: string;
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

// Caller ids come only from a valid access token; null means unauthenticated
export function resolveNotificationContext(req: NextRequest): NotificationRequestContext | null {
  const token = extractToken(req);
  const claims = token ? decodeTokenClaims(token) : null;
  if (!token || !claims || isTokenExpired(claims)) return null;
  return {
    headers: buildUpstreamHeaders(token),
    tenantId: claims.tenant_id || undefined,
    userId: claims.tenant_user_id || undefined,
    role: claims.role || undefined
  };
}
