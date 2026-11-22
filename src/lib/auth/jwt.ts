import { normalizeTier, UserTier } from './types';

// Claims issued by auth-svc (pkg/core/security/jwt.go).
export interface ZentrixTokenClaims {
  sub?: string;
  user_id?: number;
  admin_id?: string;
  tenant_id?: string;
  tenant_user_id?: string;
  role?: string;
  token_type?: string;
  exp?: number;
}

// Reads the payload without verifying the signature: tokens only come from auth-svc
// or our httpOnly cookies, and backends verify them on every call.
export function decodeTokenClaims(token: string | undefined | null): ZentrixTokenClaims | null {
  const payload = token?.split('.')[1];
  if (!payload) return null;
  try {
    let jsonStr: string;
    if (typeof Buffer !== 'undefined') {
      jsonStr = Buffer.from(payload, 'base64url').toString('utf8');
    } else if (typeof atob === 'function') {
      const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
      jsonStr = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
    } else {
      return null;
    }
    const claims = JSON.parse(jsonStr);
    return claims && typeof claims === 'object' ? claims : null;
  } catch {
    return null;
  }
}
export function isTokenExpired(claims: ZentrixTokenClaims | null): boolean {
  if (!claims?.exp) return true;
  return claims.exp <= Math.floor(Date.now() / 1000);
}

export function isValidToken(token: string | undefined | null): boolean {
  if (!token) return false;
  const claims = decodeTokenClaims(token);
  if (!claims) return false;
  return !isTokenExpired(claims);
}

export function isAdminToken(claims: ZentrixTokenClaims | null): boolean {
  return !!claims?.token_type?.startsWith('admin');
}

// Admins get the widest nav (F0); users follow their F0/F1/F2 role claim.
export function tierFromClaims(claims: ZentrixTokenClaims | null): UserTier {
  return isAdminToken(claims) ? 'F0' : normalizeTier(claims?.role);
}

export function subjectFromClaims(claims: ZentrixTokenClaims | null): string {
  if (!claims) return '';
  if (isAdminToken(claims)) return claims.admin_id || claims.sub || '';
  return claims.user_id != null ? String(claims.user_id) : claims.sub || '';
}

// Seconds until `exp`, or the fallback when the claim is missing.
export function secondsUntilExpiry(claims: ZentrixTokenClaims | null, fallback: number): number {
  if (!claims?.exp) return fallback;
  return Math.max(0, claims.exp - Math.floor(Date.now() / 1000));
}
