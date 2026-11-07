import { NextRequest, NextResponse } from 'next/server';
import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { errorResponse, successResponse } from '@/lib/gateway/response';
import { AuthUser, mapBackendUserToAuthUser } from '@/lib/auth/types';

export const ACCESS_COOKIE = 'zentrix_access_token';
export const REFRESH_COOKIE = 'zentrix_refresh_token';
export const PROFILE_COOKIE = 'zentrix_user_profile';

export const BACKEND_AUTH_BASE =
  (SERVICE_CONFIGS.AUTH.baseUrl || 'http://localhost:3001') +
  (SERVICE_CONFIGS.AUTH.prefix || '/api/v1/auth');

export function setAuthCookies(
  res: NextResponse,
  accessToken: string,
  refreshToken: string,
  accessExpiresIn: number = 900,
  userProfile?: AuthUser
) {
  const isProd = process.env.NODE_ENV === 'production';

  res.cookies.set(ACCESS_COOKIE, accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: accessExpiresIn
  });

  res.cookies.set(REFRESH_COOKIE, refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: 30 * 24 * 60 * 60 // 30 days
  });

  if (userProfile) {
    res.cookies.set(PROFILE_COOKIE, JSON.stringify(userProfile), {
      httpOnly: false, // Accessible to client UI state hydration
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60
    });
  }
}

export function clearAuthCookies(res: NextResponse) {
  res.cookies.set(ACCESS_COOKIE, '', { path: '/', maxAge: 0 });
  res.cookies.set(REFRESH_COOKIE, '', { path: '/', maxAge: 0 });
  res.cookies.set(PROFILE_COOKIE, '', { path: '/', maxAge: 0 });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const { path } = await context.params;
  const action = path?.[0] || '';

  try {
    if (action === 'login') {
      const body = await req.json();
      const upstreamRes = await fetch(`${BACKEND_AUTH_BASE}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: body.email, password: body.password })
      });

      const upstreamData = await upstreamRes.json().catch(() => null);
      if (!upstreamRes.ok || !upstreamData?.data?.token?.access_token) {
        const msg = upstreamData?.message || 'Đăng nhập không thành công';
        return errorResponse(msg, upstreamRes.status || 401, 'AUTH_FAILED');
      }

      const { user: rawUser, token } = upstreamData.data;
      const userProfile = mapBackendUserToAuthUser(rawUser);

      const res = successResponse({ user: userProfile });
      setAuthCookies(
        res,
        token.access_token,
        token.refresh_token,
        token.expires_in || 900,
        userProfile
      );
      return res;
    }

    if (action === 'register') {
      const body = await req.json();
      const upstreamRes = await fetch(`${BACKEND_AUTH_BASE}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: body.name,
          email: body.email,
          password: body.password,
          referral_code: body.referralCode || undefined
        })
      });

      const upstreamData = await upstreamRes.json().catch(() => null);
      if (!upstreamRes.ok) {
        const msg = upstreamData?.message || 'Đăng ký không thành công';
        return errorResponse(msg, upstreamRes.status || 400, 'REGISTER_FAILED');
      }

      const { user: rawUser, token } = upstreamData.data || {};
      const userProfile = mapBackendUserToAuthUser(rawUser, undefined, body.referralCode);

      const res = successResponse({ user: userProfile }, 201);
      if (token?.access_token && token?.refresh_token) {
        setAuthCookies(
          res,
          token.access_token,
          token.refresh_token,
          token.expires_in || 900,
          userProfile
        );
      }
      return res;
    }

    if (action === 'logout') {
      const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
      if (refreshToken) {
        try {
          await fetch(`${BACKEND_AUTH_BASE}/logout`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refresh_token: refreshToken })
          });
        } catch {
          // Ignore logout network failure to ensure cookies are still cleared
        }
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

      const upstreamRes = await fetch(`${BACKEND_AUTH_BASE}/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refreshToken })
      });

      const upstreamData = await upstreamRes.json().catch(() => null);
      const token = upstreamData?.data?.token || upstreamData?.data;
      if (!upstreamRes.ok || !token?.access_token) {
        const res = errorResponse('Session expired, please login again', 401, 'SESSION_EXPIRED');
        clearAuthCookies(res);
        return res;
      }

      const res = successResponse({ success: true });
      setAuthCookies(
        res,
        token.access_token,
        token.refresh_token || refreshToken,
        token.expires_in || 900
      );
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

  if (action === 'me') {
    const profileCookie = req.cookies.get(PROFILE_COOKIE)?.value;
    if (profileCookie) {
      try {
        const user = JSON.parse(profileCookie);
        return successResponse({ user });
      } catch {
        // Ignore JSON parse error and fallback to access token check
      }
    }

    const accessToken = req.cookies.get(ACCESS_COOKIE)?.value;
    if (!accessToken) {
      return errorResponse('Unauthenticated', 401, 'UNAUTHORIZED');
    }

    // Default authenticated response if profile cookie is absent
    return successResponse({
      user: {
        id: 'usr_me',
        email: '',
        name: 'Zentrix User',
        tier: 'F2',
        status: 'active'
      }
    });
  }

  return errorResponse(`Endpoint not found: /api/auth/${action}`, 404, 'NOT_FOUND');
}
