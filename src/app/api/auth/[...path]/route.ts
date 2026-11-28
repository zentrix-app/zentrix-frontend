import { NextRequest, NextResponse } from 'next/server';
import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { errorResponse, successResponse } from '@/lib/gateway/response';
import {
  AuthTokenBackendResponse,
  AuthUser,
  BackendProfileDto,
  normalizeTier,
  ReferralStatus
} from '@/lib/auth/types';
import { AUTH_COOKIES, AUTH_EXPIRY } from '@/lib/auth';
import {
  decodeTokenClaims,
  isTokenExpired,
  secondsUntilExpiry,
  subjectFromClaims,
  tierFromClaims,
  ZentrixTokenClaims
} from '@/lib/auth/jwt';

export const ACCESS_COOKIE = AUTH_COOKIES.ACCESS_TOKEN;
export const REFRESH_COOKIE = AUTH_COOKIES.REFRESH_TOKEN;
export const PROFILE_COOKIE = AUTH_COOKIES.USER_PROFILE;

export const BACKEND_AUTH_BASE =
  SERVICE_CONFIGS.AUTH.baseUrl + (SERVICE_CONFIGS.AUTH.prefix || '/api/v1/auth');

const DEFAULT_ACCESS_MAX_AGE = AUTH_EXPIRY.ACCESS_TOKEN_MAX_AGE;
const DEFAULT_REFRESH_MAX_AGE = AUTH_EXPIRY.REFRESH_TOKEN_MAX_AGE;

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
  const base = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/'
  };
  res.cookies.set(ACCESS_COOKIE, '', { ...base, maxAge: 0 });
  res.cookies.set(REFRESH_COOKIE, '', { ...base, maxAge: 0 });
  res.cookies.set(PROFILE_COOKIE, '', { ...base, maxAge: 0 });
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
  const tier = backendProfile?.role ? normalizeTier(backendProfile.role) : tierFromClaims(claims);
  // Unknown when the profile is unavailable; never default a user to unlinked
  const isLinked = backendProfile?.is_linked ?? (tier === 'F0' ? true : undefined);
  const referralStatus: ReferralStatus | undefined =
    isLinked === undefined ? undefined : isLinked ? 'linked' : 'unlinked';
  const referralCode =
    tier === 'F2'
      ? backendProfile?.parent_referral_code || undefined
      : backendProfile?.referral_code || undefined;

  return {
    id: subjectFromClaims(claims),
    email,
    name: backendProfile?.name || email.split('@')[0] || 'User',
    tier,
    status: 'active',
    tenantId: backendProfile?.tenant_id || claims?.tenant_id,
    tenantUserId: backendProfile?.tenant_user_id || claims?.tenant_user_id,
    referralCode,
    referralStatus,
    createdAt: backendProfile?.linked_at || undefined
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
      // Password login is not supported: users authenticate exclusively via broker SSO.
      const res = errorResponse(
        'Đăng nhập bằng mật khẩu không được hỗ trợ. Vui lòng đăng nhập qua sàn (SSO).',
        501,
        'NOT_SUPPORTED'
      );
      clearAuthCookies(res);
      return res;
    }

    if (action === 'sso') {
      const subAction = path?.[1] || '';
      if (subAction === 'authorize') {
        const body = await req.json().catch(() => ({}));
        const tenantCode = String(
          body?.tenant_code || process.env.NEXT_PUBLIC_APP_TENANT || 'sim'
        ).trim();
        const redirectURI = String(body?.redirect_uri || '').trim();
        const referralCode = body?.referral_code ? String(body.referral_code).trim() : undefined;

        if (!redirectURI) {
          return errorResponse('redirect_uri is required', 400, 'BAD_REQUEST');
        }

        const isRelative =
          redirectURI.startsWith('/') &&
          !redirectURI.startsWith('//') &&
          !redirectURI.includes('\\');
        let isValidAbsolute = false;
        try {
          const parsed = new URL(redirectURI);
          isValidAbsolute =
            parsed.origin === req.nextUrl.origin ||
            parsed.hostname === 'localhost' ||
            parsed.hostname === '127.0.0.1';
        } catch {
          // not a valid URL
        }

        if (!isRelative && !isValidAbsolute) {
          return errorResponse(
            'Invalid redirect_uri: open redirect or untrusted domain detected',
            400,
            'BAD_REQUEST'
          );
        }

        const { res: upstreamRes, json } = await postJson(`${BACKEND_AUTH_BASE}/sso/authorize`, {
          tenant_code: tenantCode,
          redirect_uri: redirectURI,
          referral_code: referralCode
        });

        if (!upstreamRes.ok) {
          const msg = json?.message || 'SSO authorization request failed';
          return errorResponse(msg, upstreamRes.status, 'SSO_FAILED');
        }

        return successResponse(json?.data ?? json);
      }

      if (subAction === 'callback') {
        const body = await req.json().catch(() => ({}));
        const tenantCode = String(
          body?.tenant_code || process.env.NEXT_PUBLIC_APP_TENANT || 'sim'
        ).trim();
        const code = String(body?.code || '').trim();
        const state = String(body?.state || '').trim();
        const loginTicket = String(body?.login_ticket || '').trim();
        const referralCode = body?.referral_code ? String(body.referral_code).trim() : undefined;

        if (!code || !state || !loginTicket) {
          return errorResponse('code, state and login_ticket are required', 400, 'BAD_REQUEST');
        }

        const { res: upstreamRes, json } = await postJson(`${BACKEND_AUTH_BASE}/sso/callback`, {
          tenant_code: tenantCode,
          code,
          state,
          login_ticket: loginTicket,
          referral_code: referralCode
        });

        if (!upstreamRes.ok) {
          const msg = json?.message || 'SSO token exchange failed';
          const res = errorResponse(msg, upstreamRes.status, 'SSO_FAILED');
          clearAuthCookies(res);
          return res;
        }

        const data = json?.data ?? json;
        const tokens: AuthTokenBackendResponse = {
          status: true,
          access_token: data.access_token,
          refresh_token: data.refresh_token
        };

        if (!tokens.access_token || !tokens.refresh_token) {
          const res = errorResponse('Invalid SSO tokens received from backend', 502, 'AUTH_FAILED');
          clearAuthCookies(res);
          return res;
        }

        const claims = decodeTokenClaims(tokens.access_token);
        const backendProfile = await fetchUserProfile(tokens.access_token);
        const userProfile = buildProfile(claims, data.email || '', backendProfile);

        const res = successResponse({ user: userProfile });
        setSessionCookies(res, tokens, userProfile);
        return res;
      }

      return errorResponse(`Endpoint not found: /api/auth/sso/${subAction}`, 404, 'NOT_FOUND');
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
      const res = successResponse({ message: 'Đăng xuất thành công' });
      clearAuthCookies(res);
      return res;
    }

    if (action === 'refresh') {
      const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
      if (!refreshToken) {
        return errorResponse('Phiên đăng nhập đã hết hạn', 401, 'UNAUTHORIZED');
      }

      const { res: upstreamRes, json } = await postJson(`${BACKEND_AUTH_BASE}/token/refresh`, {
        refresh_token: refreshToken
      });

      if (!upstreamRes.ok) {
        const res = errorResponse('Không thể làm mới phiên đăng nhập', 401, 'SESSION_EXPIRED');
        clearAuthCookies(res);
        return res;
      }

      const tokens = readTokens(json);
      if (!tokens) {
        const res = errorResponse('Phản hồi token không hợp lệ', 502, 'AUTH_FAILED');
        clearAuthCookies(res);
        return res;
      }

      const res = successResponse({ message: 'Token refreshed' });
      setAuthCookies(
        res,
        tokens.access_token,
        tokens.refresh_token,
        secondsUntilExpiry(decodeTokenClaims(tokens.access_token), DEFAULT_ACCESS_MAX_AGE),
        undefined,
        secondsUntilExpiry(decodeTokenClaims(tokens.refresh_token), DEFAULT_REFRESH_MAX_AGE)
      );
      return res;
    }

    return errorResponse(`Endpoint not found: /api/auth/${action}`, 404, 'NOT_FOUND');
  } catch {
    return errorResponse('Lỗi máy chủ nội bộ', 500, 'INTERNAL_SERVER_ERROR');
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const { path } = await context.params;
  const action = path?.[0] || '';

  if (action === 'me') {
    const accessToken = req.cookies.get(ACCESS_COOKIE)?.value;
    const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;

    if (!accessToken && !refreshToken) {
      return errorResponse('Chưa đăng nhập', 401, 'UNAUTHORIZED');
    }

    const claims = decodeTokenClaims(accessToken);
    const expired = !claims || isTokenExpired(claims);

    if (expired) {
      if (!refreshToken) {
        const res = errorResponse('Phiên đăng nhập đã hết hạn', 401, 'UNAUTHORIZED');
        clearAuthCookies(res);
        return res;
      }

      const { res: upstreamRes, json } = await postJson(`${BACKEND_AUTH_BASE}/token/refresh`, {
        refresh_token: refreshToken
      });

      if (!upstreamRes.ok) {
        const res = errorResponse('Phiên đăng nhập đã hết hạn', 401, 'UNAUTHORIZED');
        clearAuthCookies(res);
        return res;
      }

      const tokens = readTokens(json);
      if (!tokens) {
        const res = errorResponse('Phản hồi token không hợp lệ', 502, 'AUTH_FAILED');
        clearAuthCookies(res);
        return res;
      }

      const newClaims = decodeTokenClaims(tokens.access_token);
      const backendProfile = await fetchUserProfile(tokens.access_token);
      const userProfile = buildProfile(newClaims, backendProfile?.email || '', backendProfile);

      const res = successResponse({ user: userProfile });
      setSessionCookies(res, tokens, userProfile);
      return res;
    }

    const profileCookie = req.cookies.get(PROFILE_COOKIE)?.value;
    if (profileCookie) {
      try {
        const cached = JSON.parse(profileCookie) as AuthUser;
        const trustedId = subjectFromClaims(claims);
        const trustedTier = tierFromClaims(claims);
        if (
          cached &&
          cached.id === trustedId &&
          cached.tier === trustedTier &&
          cached.referralStatus &&
          (trustedTier !== 'F2' ||
            (cached.referralStatus === 'linked' && Boolean(cached.referralCode)))
        ) {
          return successResponse({ user: cached });
        }
      } catch {
        // Cached profile corrupted, re-fetch
      }
    }

    const backendProfile = await fetchUserProfile(accessToken!);
    const userProfile = buildProfile(claims, backendProfile?.email || '', backendProfile);

    const res = successResponse({ user: userProfile });
    const accessRemaining = secondsUntilExpiry(claims, DEFAULT_ACCESS_MAX_AGE);
    const refreshClaims = decodeTokenClaims(refreshToken);
    const refreshRemaining = secondsUntilExpiry(refreshClaims, DEFAULT_REFRESH_MAX_AGE);
    setAuthCookies(
      res,
      accessToken!,
      refreshToken || '',
      accessRemaining,
      userProfile,
      refreshRemaining
    );
    return res;
  }

  return errorResponse(`Endpoint not found: /api/auth/${action}`, 404, 'NOT_FOUND');
}
