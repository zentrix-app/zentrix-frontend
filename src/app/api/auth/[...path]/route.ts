import { NextRequest, NextResponse } from 'next/server';
import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { errorResponse, successResponse } from '@/lib/gateway/response';
import { AuthTokenBackendResponse, AuthUser, BackendProfileDto } from '@/lib/auth/types';
import {
  decodeTokenClaims,
  isAdminToken,
  isTokenExpired,
  secondsUntilExpiry,
  subjectFromClaims,
  tierFromClaims,
  ZentrixTokenClaims
} from '@/lib/auth/jwt';

export const ACCESS_COOKIE = 'zentrix_access_token';
export const REFRESH_COOKIE = 'zentrix_refresh_token';
export const PROFILE_COOKIE = 'zentrix_user_profile';
export const ADMIN_ACCESS_COOKIE = 'zentrix_admin_access_token';
export const ADMIN_REFRESH_COOKIE = 'zentrix_admin_refresh_token';
export const ADMIN_PROFILE_COOKIE = 'zentrix_admin_profile';

export const BACKEND_AUTH_BASE =
  (SERVICE_CONFIGS.AUTH.baseUrl || 'http://localhost:3001') +
  (SERVICE_CONFIGS.AUTH.prefix || '/api/v1/auth');

const DEFAULT_ACCESS_MAX_AGE = 15 * 60;
const DEFAULT_REFRESH_MAX_AGE = 30 * 24 * 60 * 60;

export function setAuthCookies(
  res: NextResponse,
  accessToken: string,
  refreshToken: string,
  accessExpiresIn: number = DEFAULT_ACCESS_MAX_AGE,
  userProfile?: AuthUser,
  refreshExpiresIn: number = DEFAULT_REFRESH_MAX_AGE
) {
  const base = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/'
  };

  res.cookies.set(ACCESS_COOKIE, accessToken, { ...base, maxAge: accessExpiresIn });
  res.cookies.set(REFRESH_COOKIE, refreshToken, { ...base, maxAge: refreshExpiresIn });

  if (userProfile) {
    // Only read server-side by GET /api/auth/me
    res.cookies.set(PROFILE_COOKIE, JSON.stringify(userProfile), {
      ...base,
      maxAge: refreshExpiresIn
    });
  }
}

export function clearAuthCookies(res: NextResponse) {
  res.cookies.set(ACCESS_COOKIE, '', { path: '/', maxAge: 0 });
  res.cookies.set(REFRESH_COOKIE, '', { path: '/', maxAge: 0 });
  res.cookies.set(PROFILE_COOKIE, '', { path: '/', maxAge: 0 });
}

async function postJson(url: string, payload: unknown) {
  const headers = new Headers({ 'Content-Type': 'application/json' });
  const config = SERVICE_CONFIGS.AUTH;
  if (config.apiKeyHeader && config.apiKey) {
    headers.set(config.apiKeyHeader, config.apiKey);
  }
  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload)
  });
  const json = await res.json().catch(() => null);
  return { res, json };
}

function readTokens(json: unknown): AuthTokenBackendResponse | null {
  const data = (json as { data?: Partial<AuthTokenBackendResponse> } | null)?.data;
  if (!data?.access_token || !data?.refresh_token) return null;
  return data as AuthTokenBackendResponse;
}

// Admin tokens are rejected by auth-svc /me, so only users get a backend profile.
async function fetchUserProfile(accessToken: string): Promise<BackendProfileDto | null> {
  try {
    const headers = new Headers({ Authorization: `Bearer ${accessToken}` });
    const config = SERVICE_CONFIGS.AUTH;
    if (config.apiKeyHeader && config.apiKey) {
      headers.set(config.apiKeyHeader, config.apiKey);
    }
    const res = await fetch(`${BACKEND_AUTH_BASE}/me`, {
      headers
    });
    if (!res.ok) return null;
    const json = await res.json().catch(() => null);
    return json?.data ?? null;
  } catch {
    return null;
  }
}

function buildProfile(
  claims: ZentrixTokenClaims | null,
  fallbackEmail: string,
  backendProfile?: BackendProfileDto | null
): AuthUser {
  const email = backendProfile?.email || fallbackEmail;
  return {
    id: subjectFromClaims(claims),
    email,
    name: backendProfile?.name || email.split('@')[0] || (isAdminToken(claims) ? 'Admin' : 'User'),
    tier: tierFromClaims(claims),
    status: 'active',
    tenantId: claims?.tenant_id,
    tenantUserId: claims?.tenant_user_id
  };
}

function setSessionCookies(
  res: NextResponse,
  tokens: AuthTokenBackendResponse,
  userProfile?: AuthUser
) {
  setAuthCookies(
    res,
    tokens.access_token,
    tokens.refresh_token,
    secondsUntilExpiry(decodeTokenClaims(tokens.access_token), DEFAULT_ACCESS_MAX_AGE),
    userProfile,
    secondsUntilExpiry(decodeTokenClaims(tokens.refresh_token), DEFAULT_REFRESH_MAX_AGE)
  );
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const { path } = await context.params;
  const action = path?.[0] || '';

  try {
    if (action === 'login') {
      const body = await req.json().catch(() => ({}));
      const email = String(body?.email ?? '')
        .trim()
        .toLowerCase();
      const { res: upstreamRes, json } = await postJson(`${BACKEND_AUTH_BASE}/login`, {
        email,
        password: body?.password
      });

      if (!upstreamRes.ok) {
        const msg =
          upstreamRes.status === 401
            ? 'Email hoặc mật khẩu không đúng'
            : json?.message || 'Đăng nhập không thành công';
        return errorResponse(msg, upstreamRes.status, 'AUTH_FAILED');
      }

      const tokens = readTokens(json);
      if (!tokens) {
        return errorResponse('Phản hồi đăng nhập không hợp lệ', 502, 'AUTH_FAILED');
      }

      const claims = decodeTokenClaims(tokens.access_token);
      const backendProfile = isAdminToken(claims)
        ? null
        : await fetchUserProfile(tokens.access_token);
      const userProfile = buildProfile(claims, email, backendProfile);

      const res = successResponse({ user: userProfile });
      setSessionCookies(res, tokens, userProfile);
      return res;
    }

    if (action === 'admin-login') {
      const body = await req.json().catch(() => ({}));
      const email = String(body?.email ?? '')
        .trim()
        .toLowerCase();
      const { res: upstreamRes, json } = await postJson(`${BACKEND_AUTH_BASE}/admin/login`, {
        email,
        password: body?.password
      });

      if (!upstreamRes.ok) {
        const msg =
          upstreamRes.status === 401
            ? 'Email hoặc mật khẩu admin không đúng'
            : json?.message || 'Đăng nhập admin không thành công';
        return errorResponse(msg, upstreamRes.status, 'AUTH_FAILED');
      }

      const tokens = readTokens(json);
      if (!tokens) {
        return errorResponse('Phản hồi đăng nhập không hợp lệ', 502, 'AUTH_FAILED');
      }

      const adminData = json?.data;
      const adminProfile = {
        id: adminData?.admin_id || 'admin',
        email,
        role: adminData?.role || 'SUPER_ADMIN'
      };

      const res = successResponse({ admin: adminProfile });
      const base = {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax' as const,
        path: '/'
      };
      res.cookies.set(ADMIN_ACCESS_COOKIE, tokens.access_token, {
        ...base,
        maxAge: secondsUntilExpiry(decodeTokenClaims(tokens.access_token), DEFAULT_ACCESS_MAX_AGE)
      });
      res.cookies.set(ADMIN_REFRESH_COOKIE, tokens.refresh_token, {
        ...base,
        maxAge: secondsUntilExpiry(decodeTokenClaims(tokens.refresh_token), DEFAULT_REFRESH_MAX_AGE)
      });
      res.cookies.set(ADMIN_PROFILE_COOKIE, JSON.stringify(adminProfile), {
        ...base,
        maxAge: DEFAULT_REFRESH_MAX_AGE
      });
      return res;
    }

    if (action === 'admin-logout') {
      const refreshToken = req.cookies.get(ADMIN_REFRESH_COOKIE)?.value;
      if (refreshToken) {
        await postJson(`${BACKEND_AUTH_BASE}/logout`, {
          refresh_token: refreshToken
        }).catch(() => null);
      }
      const res = successResponse({ message: 'Admin logged out successfully' });
      res.cookies.set(ADMIN_ACCESS_COOKIE, '', { path: '/', maxAge: 0 });
      res.cookies.set(ADMIN_REFRESH_COOKIE, '', { path: '/', maxAge: 0 });
      res.cookies.set(ADMIN_PROFILE_COOKIE, '', { path: '/', maxAge: 0 });
      return res;
    }

    if (action === 'register') {
      // auth-svc has no password sign-up: users join via broker SSO.
      return errorResponse(
        'Đăng ký bằng mật khẩu không được hỗ trợ. Vui lòng đăng nhập qua sàn (SSO).',
        501,
        'NOT_SUPPORTED'
      );
    }

    if (action === 'logout') {
      const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
      if (refreshToken) {
        // Revoke token on Go backend TokenStore (Redis/In-memory)
        await postJson(`${BACKEND_AUTH_BASE}/logout`, {
          refresh_token: refreshToken
        }).catch(() => null);
      }
      const res = successResponse({ message: 'Logged out successfully' });
      clearAuthCookies(res);
      return res;
    }

    if (action === 'refresh') {
      const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
      if (!refreshToken) {
        return errorResponse('Missing refresh token', 401, 'UNAUTHORIZED');
      }

      const { res: upstreamRes, json } = await postJson(`${BACKEND_AUTH_BASE}/token/refresh`, {
        refresh_token: refreshToken
      });

      const tokens = upstreamRes.ok ? readTokens(json) : null;
      if (!tokens) {
        const res = errorResponse('Session expired, please login again', 401, 'SESSION_EXPIRED');
        clearAuthCookies(res);
        return res;
      }

      const res = successResponse({ success: true });
      setSessionCookies(res, tokens);
      return res;
    }

    return errorResponse(`Endpoint not found: /api/auth/${action}`, 404, 'NOT_FOUND');
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Internal auth server error';
    return errorResponse(msg, 500, 'INTERNAL_ERROR');
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const { path } = await context.params;
  const action = path?.[0] || '';

  if (action === 'admin-me') {
    let rawAccess = req.cookies.get(ADMIN_ACCESS_COOKIE)?.value;
    let claims = decodeTokenClaims(rawAccess);
    let newTokens: AuthTokenBackendResponse | null = null;

    if (!claims || isTokenExpired(claims) || !isAdminToken(claims)) {
      const refreshToken = req.cookies.get(ADMIN_REFRESH_COOKIE)?.value;
      if (refreshToken) {
        try {
          const { res: upstreamRes, json } = await postJson(`${BACKEND_AUTH_BASE}/token/refresh`, {
            refresh_token: refreshToken
          });
          if (upstreamRes.ok) {
            newTokens = readTokens(json);
            if (newTokens) {
              rawAccess = newTokens.access_token;
              claims = decodeTokenClaims(rawAccess);
            }
          }
        } catch {
          // fall through
        }
      }
    }

    if (!claims || isTokenExpired(claims) || !isAdminToken(claims)) {
      return errorResponse('Unauthenticated Admin', 401, 'UNAUTHORIZED');
    }

    let stored: { id?: string; email?: string; role?: string } = {};
    try {
      stored = JSON.parse(req.cookies.get(ADMIN_PROFILE_COOKIE)?.value || '{}');
    } catch {
      // ignore
    }

    const admin = {
      id: claims.admin_id || claims.sub || stored.id || 'admin',
      email: stored.email || 'admin@sim.local',
      role: claims.role || stored.role || 'SUPER_ADMIN'
    };

    const res = successResponse({ admin });
    if (newTokens) {
      const base = {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax' as const,
        path: '/'
      };
      res.cookies.set(ADMIN_ACCESS_COOKIE, newTokens.access_token, {
        ...base,
        maxAge: secondsUntilExpiry(
          decodeTokenClaims(newTokens.access_token),
          DEFAULT_ACCESS_MAX_AGE
        )
      });
      res.cookies.set(ADMIN_REFRESH_COOKIE, newTokens.refresh_token, {
        ...base,
        maxAge: secondsUntilExpiry(
          decodeTokenClaims(newTokens.refresh_token),
          DEFAULT_REFRESH_MAX_AGE
        )
      });
    }
    return res;
  }

  if (action === 'me') {
    let rawAccess = req.cookies.get(ACCESS_COOKIE)?.value;
    let claims = decodeTokenClaims(rawAccess);
    let newTokens: AuthTokenBackendResponse | null = null;

    if (!claims || isTokenExpired(claims)) {
      // Access token missing or expired: attempt recovery using refresh token
      const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
      if (refreshToken) {
        try {
          const { res: upstreamRes, json } = await postJson(`${BACKEND_AUTH_BASE}/token/refresh`, {
            refresh_token: refreshToken
          });
          if (upstreamRes.ok) {
            newTokens = readTokens(json);
            if (newTokens) {
              rawAccess = newTokens.access_token;
              claims = decodeTokenClaims(rawAccess);
            }
          }
        } catch {
          // Fall through to 401
        }
      }
    }

    if (!claims || isTokenExpired(claims)) {
      return errorResponse('Unauthenticated', 401, 'UNAUTHORIZED');
    }

    let stored: Partial<AuthUser> = {};
    try {
      stored = JSON.parse(req.cookies.get(PROFILE_COOKIE)?.value || '{}');
    } catch {
      // Ignore a malformed profile cookie
    }

    // Identity and tier always come from the token, not the profile cookie.
    const user: AuthUser = {
      ...buildProfile(claims, stored.email || ''),
      ...(stored.name ? { name: stored.name } : {})
    };
    const res = successResponse({ user });
    if (newTokens) {
      setSessionCookies(res, newTokens, user);
    }
    return res;
  }

  return errorResponse(`Endpoint not found: /api/auth/${action}`, 404, 'NOT_FOUND');
}
