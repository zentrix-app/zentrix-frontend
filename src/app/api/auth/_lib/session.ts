import type { NextRequest, NextResponse } from 'next/server';
import { errorResponse, successResponse } from '@/lib/gateway/response';
import type { AuthUser } from '@/lib/auth/types';
import {
  decodeTokenClaims,
  isTokenExpired,
  secondsUntilExpiry,
  subjectFromClaims,
  tierFromClaims
} from '@/lib/auth/jwt';
import { BACKEND_PATHS, backendUrl, fetchUserProfile, postJson, readTokens } from './backend';
import {
  ACCESS_COOKIE,
  clearAuthCookies,
  DEFAULT_ACCESS_MAX_AGE,
  DEFAULT_REFRESH_MAX_AGE,
  PROFILE_COOKIE,
  REFRESH_COOKIE,
  setAuthCookies,
  setSessionCookies
} from './cookies';
import { buildProfile } from './profile';

const REFERRAL_REQUIRED_TIER = 'F2';

function failWithClearedCookies(message: string, status: number, code: string): NextResponse {
  const res = errorResponse(message, status, code);
  clearAuthCookies(res);
  return res;
}

export async function handleLogout(req: NextRequest): Promise<NextResponse> {
  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
  if (refreshToken) {
    // Revoke token on Go backend TokenStore (Redis/In-memory)
    await postJson(backendUrl(BACKEND_PATHS.LOGOUT), { refresh_token: refreshToken }).catch(
      () => null
    );
  }
  const res = successResponse({ message: 'Đăng xuất thành công' });
  clearAuthCookies(res);
  return res;
}

export async function handleRefresh(req: NextRequest): Promise<NextResponse> {
  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) {
    return errorResponse('Phiên đăng nhập đã hết hạn', 401, 'UNAUTHORIZED');
  }

  const { res: upstreamRes, json } = await postJson(backendUrl(BACKEND_PATHS.TOKEN_REFRESH), {
    refresh_token: refreshToken
  });
  if (!upstreamRes.ok) {
    return failWithClearedCookies('Không thể làm mới phiên đăng nhập', 401, 'SESSION_EXPIRED');
  }

  const tokens = readTokens(json);
  if (!tokens) {
    return failWithClearedCookies('Phản hồi token không hợp lệ', 502, 'AUTH_FAILED');
  }

  const res = successResponse({ message: 'Token refreshed' });
  setSessionCookies(res, tokens);
  return res;
}

async function recoverSession(refreshToken: string): Promise<NextResponse> {
  const { res: upstreamRes, json } = await postJson(backendUrl(BACKEND_PATHS.TOKEN_REFRESH), {
    refresh_token: refreshToken
  });
  if (!upstreamRes.ok) {
    return failWithClearedCookies('Phiên đăng nhập đã hết hạn', 401, 'UNAUTHORIZED');
  }

  const tokens = readTokens(json);
  if (!tokens) {
    return failWithClearedCookies('Phản hồi token không hợp lệ', 502, 'AUTH_FAILED');
  }

  const newClaims = decodeTokenClaims(tokens.access_token);
  const backendProfile = await fetchUserProfile(tokens.access_token);
  const userProfile = buildProfile(newClaims, backendProfile?.email || '', backendProfile);

  const res = successResponse({ user: userProfile });
  setSessionCookies(res, tokens, userProfile);
  return res;
}

function readCachedProfile(
  raw: string | undefined,
  claims: ReturnType<typeof decodeTokenClaims>
): AuthUser | null {
  if (!raw) return null;
  try {
    const cached = JSON.parse(raw) as AuthUser;
    const trustedTier = tierFromClaims(claims);
    const isValid =
      cached &&
      cached.id === subjectFromClaims(claims) &&
      cached.tier === trustedTier &&
      cached.referralStatus &&
      (trustedTier !== REFERRAL_REQUIRED_TIER ||
        (cached.referralStatus === 'linked' && Boolean(cached.referralCode)));
    return isValid ? cached : null;
  } catch {
    return null; // Cached profile corrupted, re-fetch
  }
}

export async function handleMe(req: NextRequest): Promise<NextResponse> {
  const accessToken = req.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;

  if (!accessToken && !refreshToken) {
    return errorResponse('Chưa đăng nhập', 401, 'UNAUTHORIZED');
  }

  const claims = decodeTokenClaims(accessToken);
  if (!claims || isTokenExpired(claims)) {
    if (!refreshToken) {
      return failWithClearedCookies('Phiên đăng nhập đã hết hạn', 401, 'UNAUTHORIZED');
    }
    return recoverSession(refreshToken);
  }

  const cached = readCachedProfile(req.cookies.get(PROFILE_COOKIE)?.value, claims);
  if (cached) return successResponse({ user: cached });

  const backendProfile = await fetchUserProfile(accessToken!);
  const userProfile = buildProfile(claims, backendProfile?.email || '', backendProfile);

  const res = successResponse({ user: userProfile });
  setAuthCookies(
    res,
    accessToken!,
    refreshToken || '',
    secondsUntilExpiry(claims, DEFAULT_ACCESS_MAX_AGE),
    userProfile,
    secondsUntilExpiry(decodeTokenClaims(refreshToken), DEFAULT_REFRESH_MAX_AGE)
  );
  return res;
}
