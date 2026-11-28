import { NextRequest, NextResponse } from 'next/server';
import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { errorResponse, successResponse } from '@/lib/gateway/response';
import {
  AuthTokenBackendResponse,
  AuthUser,
  BackendProfileDto,
  ReferralStatus
} from '@/lib/auth/types';
import { AUTH_COOKIES, AUTH_EXPIRY, LoginErrorCode, TOTP_CODE_PATTERN } from '@/lib/auth/constants';
import {
  decodeTokenClaims,
  isAdminToken,
  isTokenExpired,
  secondsUntilExpiry,
  subjectFromClaims,
  tierFromClaims,
  ZentrixTokenClaims
} from '@/lib/auth/jwt';
import {
  canFetchReferralInfo,
  fetchReferralInfo,
  needsReferralRefresh,
  type ReferralInfo
} from '@/lib/auth/referral.server';
import { PROFILE_REFRESH } from '@/lib/auth/constants';

export const ACCESS_COOKIE = AUTH_COOKIES.ACCESS_TOKEN;
export const REFRESH_COOKIE = AUTH_COOKIES.REFRESH_TOKEN;
export const PROFILE_COOKIE = AUTH_COOKIES.USER_PROFILE;

export const BACKEND_AUTH_BASE =
  SERVICE_CONFIGS.AUTH.baseUrl + (SERVICE_CONFIGS.AUTH.prefix || '/api/v1/auth');

// auth-svc no longer distinguishes wrong email, password or TOTP: all are a generic 401
const LOGIN_FAILURES = new Map<number, { message: string; code: LoginErrorCode }>([
  [401, { message: 'Invalid credentials', code: LoginErrorCode.INVALID_CREDENTIALS }],
  [403, { message: 'Account is locked', code: LoginErrorCode.ACCOUNT_LOCKED }]
]);
const GENERIC_LOGIN_FAILURE = { message: 'Login failed', code: LoginErrorCode.LOGIN_FAILED };

const REFRESH_PARAM = PROFILE_REFRESH.PARAM;
const REFRESH_REFERRAL = PROFILE_REFRESH.REFERRAL;

const DEFAULT_ACCESS_MAX_AGE = AUTH_EXPIRY.ACCESS_TOKEN_MAX_AGE;
const DEFAULT_REFRESH_MAX_AGE = AUTH_EXPIRY.REFRESH_TOKEN_MAX_AGE;

function authCookieBase() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/'
  };
}

// Only read server-side (GET /api/auth/me, getServerAuthUser)
function setProfileCookie(res: NextResponse, userProfile: AuthUser, maxAge: number) {
  res.cookies.set(PROFILE_COOKIE, JSON.stringify(userProfile), { ...authCookieBase(), maxAge });
}

export function setAuthCookies(
  res: NextResponse,
  accessToken: string,
  refreshToken: string,
  accessExpiresIn: number = DEFAULT_ACCESS_MAX_AGE,
  userProfile?: AuthUser,
  refreshExpiresIn: number = DEFAULT_REFRESH_MAX_AGE
) {
  const base = authCookieBase();
  res.cookies.set(ACCESS_COOKIE, accessToken, { ...base, maxAge: accessExpiresIn });
  res.cookies.set(REFRESH_COOKIE, refreshToken, { ...base, maxAge: refreshExpiresIn });
  if (userProfile) setProfileCookie(res, userProfile, refreshExpiresIn);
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
  backendProfile?: BackendProfileDto | null,
  referral: ReferralInfo = {}
): AuthUser {
  const email = backendProfile?.email || fallbackEmail;
  return {
    id: subjectFromClaims(claims),
    email,
    name: backendProfile?.name || email.split('@')[0] || (isAdminToken(claims) ? 'Admin' : 'User'),
    tier: tierFromClaims(claims),
    status: 'active',
    tenantId: claims?.tenant_id,
    tenantUserId: claims?.tenant_user_id,
    ...(referral.referralCode ? { referralCode: referral.referralCode } : {}),
    ...(referral.referralStatus ? { referralStatus: referral.referralStatus } : {})
  };
}

// Backend profile and referral info for a freshly issued user token
async function loadUserDetails(accessToken: string, claims: ZentrixTokenClaims | null) {
  if (isAdminToken(claims)) return { backendProfile: null, referral: {} as ReferralInfo };
  const [backendProfile, referral] = await Promise.all([
    fetchUserProfile(accessToken),
    fetchReferralInfo(accessToken, claims)
  ]);
  return { backendProfile, referral };
}

// Referral fields persisted in the profile cookie by login/SSO
function storedReferral(stored: Partial<AuthUser>): ReferralInfo {
  return {
    ...(typeof stored.referralCode === 'string' && stored.referralCode
      ? { referralCode: stored.referralCode }
      : {}),
    ...(stored.referralStatus === ReferralStatus.LINKED ||
    stored.referralStatus === ReferralStatus.UNLINKED
      ? { referralStatus: stored.referralStatus }
      : {})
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
      const password = typeof body?.password === 'string' ? body.password : '';
      const totpCode = String(body?.totp_code ?? '').trim();
      if (!email || !password || !TOTP_CODE_PATTERN.test(totpCode)) {
        return errorResponse(
          'Email, password and a 6-digit code are required',
          400,
          LoginErrorCode.INVALID_INPUT
        );
      }

      // Admin-only password login: users sign in via broker SSO
      const { res: upstreamRes, json } = await postJson(`${BACKEND_AUTH_BASE}/admin/login`, {
        email,
        password,
        totp_code: totpCode
      });

      if (!upstreamRes.ok) {
        const failure = LOGIN_FAILURES.get(upstreamRes.status) ?? GENERIC_LOGIN_FAILURE;
        return errorResponse(failure.message, upstreamRes.status, failure.code);
      }

      const tokens = readTokens(json);
      if (!tokens) {
        return errorResponse('Invalid login response', 502, LoginErrorCode.LOGIN_FAILED);
      }

      const claims = decodeTokenClaims(tokens.access_token);
      const { backendProfile, referral } = await loadUserDetails(tokens.access_token, claims);
      const userProfile = buildProfile(claims, email, backendProfile, referral);

      const res = successResponse({ user: userProfile });
      setSessionCookies(res, tokens, userProfile);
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
          redirect_uri: redirectURI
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

        if (!code || !state || !loginTicket) {
          return errorResponse('code, state and login_ticket are required', 400, 'BAD_REQUEST');
        }

        const { res: upstreamRes, json } = await postJson(`${BACKEND_AUTH_BASE}/sso/callback`, {
          tenant_code: tenantCode,
          code,
          state,
          login_ticket: loginTicket
        });

        if (!upstreamRes.ok) {
          const msg = json?.message || 'SSO token exchange failed';
          return errorResponse(msg, upstreamRes.status, 'SSO_FAILED');
        }

        const data = json?.data ?? json;
        const tokens: AuthTokenBackendResponse = {
          status: true,
          access_token: data.access_token,
          refresh_token: data.refresh_token
        };

        if (!tokens.access_token || !tokens.refresh_token) {
          return errorResponse('Invalid SSO tokens received from backend', 502, 'AUTH_FAILED');
        }

        const claims = decodeTokenClaims(tokens.access_token);
        const { backendProfile, referral } = await loadUserDetails(tokens.access_token, claims);
        const userProfile = buildProfile(claims, data.email || '', backendProfile, referral);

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

    let storedProfile: Partial<AuthUser> = {};
    try {
      storedProfile = JSON.parse(req.cookies.get(PROFILE_COOKIE)?.value || '{}');
    } catch {
      // Ignore a malformed profile cookie
    }

    // Referral info comes from wallet-svc /tree/me; reload while incomplete or still unlinked
    const stored = storedReferral(storedProfile);
    const forceReload = req.nextUrl.searchParams.get(REFRESH_PARAM) === REFRESH_REFERRAL;
    const shouldLoadReferral =
      canFetchReferralInfo(claims) && (forceReload || needsReferralRefresh(stored, claims));
    const fetched =
      rawAccess && shouldLoadReferral ? await fetchReferralInfo(rawAccess, claims) : {};
    const referral: ReferralInfo = { ...stored, ...fetched };
    const referralChanged =
      referral.referralCode !== stored.referralCode ||
      referral.referralStatus !== stored.referralStatus;

    // Identity and tier always come from the token, not the profile cookie.
    const user: AuthUser = {
      ...buildProfile(claims, storedProfile.email || '', null, referral),
      ...(storedProfile.name ? { name: storedProfile.name } : {})
    };
    const res = successResponse({ user });
    if (newTokens) {
      setSessionCookies(res, newTokens, user);
    } else if (referralChanged) {
      const refreshClaims = decodeTokenClaims(req.cookies.get(REFRESH_COOKIE)?.value);
      setProfileCookie(res, user, secondsUntilExpiry(refreshClaims, DEFAULT_REFRESH_MAX_AGE));
    }
    return res;
  }

  return errorResponse(`Endpoint not found: /api/auth/${action}`, 404, 'NOT_FOUND');
}
