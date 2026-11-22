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

function parseBase64Json(segment: string): Record<string, unknown> | null {
  try {
    let jsonStr: string;
    if (typeof Buffer !== 'undefined') {
      jsonStr = Buffer.from(segment, 'base64url').toString('utf8');
    } else if (typeof atob === 'function') {
      const base64 = segment.replace(/-/g, '+').replace(/_/g, '/');
      jsonStr = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
    } else {
      return null;
    }
    const parsed = JSON.parse(jsonStr);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Validates basic JWT structure (3 dot-separated non-empty segments, valid algorithm header).
 * Explicitly rejects tokens with alg 'none' or missing headers.
 */
export function isValidJwtStructure(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  if (!parts[0] || !parts[1] || !parts[2]) return false;

  const header = parseBase64Json(parts[0]);
  if (!header || typeof header !== 'object') return false;
  const alg = typeof header.alg === 'string' ? header.alg.toUpperCase() : '';
  if (!alg || alg === 'NONE') return false;

  return true;
}

// Reads the payload without verifying the cryptographic signature: backends verify signature on every call.
export function decodeTokenClaims(token: string | undefined | null): ZentrixTokenClaims | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3 || !parts[1]) return null;
  return parseBase64Json(parts[1]) as ZentrixTokenClaims | null;
}

export function isTokenExpired(claims: ZentrixTokenClaims | null): boolean {
  if (!claims?.exp) return true;
  return claims.exp <= Math.floor(Date.now() / 1000);
}

export function isValidToken(token: string | undefined | null): boolean {
  if (!token) return false;
  if (!isValidJwtStructure(token)) return false;
  const claims = decodeTokenClaims(token);
  if (!claims) return false;
  if (!claims.sub && claims.user_id == null && !claims.admin_id) return false;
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
