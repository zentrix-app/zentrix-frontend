import type { NextRequest, NextResponse } from 'next/server';
import { errorResponse, successResponse } from '@/lib/gateway/response';
import {
  RefreshStatus,
  refreshTokens,
  signOut,
  type RefreshedTokens
} from '@/lib/proxy/token-refresh';
import { isSignedOut } from '@/lib/proxy/session-state';
import {
  AgentStatus,
  UserTier,
  type AuthTokenBackendResponse,
  type AuthUser
} from '@/lib/auth/types';
import {
  decodeTokenClaims,
  isTokenExpired,
  subjectFromClaims,
  tierFromClaims
} from '@/lib/auth/jwt';
import { fetchUserProfile } from './backend';
import {
  ACCESS_COOKIE,
  clearAuthCookies,
  PROFILE_COOKIE,
  REFRESH_COOKIE,
  setProfileCookie,
  setSessionCookies
} from './cookies';
import { buildProfile } from './profile';

function failWithClearedCookies(message: string, status: number, code: string): NextResponse {
  const res = errorResponse(message, status, code);
  clearAuthCookies(res);
  return res;
}

const toBackendTokens = (tokens: RefreshedTokens): AuthTokenBackendResponse => ({
  status: true,
  ...tokens
});

// A refusal keeps the cookies: a parallel request may have just replaced them with a valid pair
function refreshFailure(
  status: Exclude<RefreshStatus, RefreshStatus.OK>,
  message: string,
  code: string
): NextResponse {
  if (status === RefreshStatus.INVALID) {
    return failWithClearedCookies('Phản hồi token không hợp lệ', 502, 'AUTH_FAILED');
  }
  return status === RefreshStatus.UNAVAILABLE
    ? errorResponse('Dịch vụ đăng nhập tạm thời gián đoạn', 503, 'AUTH_UNAVAILABLE')
    : errorResponse(message, 401, code);
}

// Keeps the cookies: a slow request of the ended session must not erase a new login
const signedOutResponse = () => errorResponse('Chưa đăng nhập', 401, 'UNAUTHORIZED');

export async function handleLogout(req: NextRequest): Promise<NextResponse> {
  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
  if (refreshToken) {
    await signOut(refreshToken);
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

  const result = await refreshTokens(refreshToken);
  if (result.status !== RefreshStatus.OK) {
    return refreshFailure(result.status, 'Không thể làm mới phiên đăng nhập', 'SESSION_EXPIRED');
  }

  const res = successResponse({ message: 'Token refreshed' });
  setSessionCookies(res, toBackendTokens(result.tokens));
  return res;
}

async function recoverSession(refreshToken: string): Promise<NextResponse> {
  const result = await refreshTokens(refreshToken);
  if (result.status !== RefreshStatus.OK) {
    return refreshFailure(result.status, 'Phiên đăng nhập đã hết hạn', 'UNAUTHORIZED');
  }

  return respondWithSession(refreshToken, result.tokens);
}

async function respondWithSession(
  refreshToken: string,
  refreshed: RefreshedTokens
): Promise<NextResponse> {
  const tokens = toBackendTokens(refreshed);
  const newClaims = decodeTokenClaims(tokens.access_token);
  const backendProfile = await fetchUserProfile(tokens.access_token);
  const userProfile = buildProfile(newClaims, backendProfile?.email || '', backendProfile);

  // The profile request takes time, and the user may have signed out meanwhile
  if (isSignedOut(refreshToken)) return signedOutResponse();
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
      cached.agentStatus &&
      (trustedTier !== UserTier.F2 || cached.agentStatus === AgentStatus.LINKED);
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

  if (isSignedOut(refreshToken)) return signedOutResponse();

  const claims = decodeTokenClaims(accessToken);
  if (!claims || isTokenExpired(claims)) {
    if (!refreshToken) {
      return failWithClearedCookies('Phiên đăng nhập đã hết hạn', 401, 'UNAUTHORIZED');
    }
    return recoverSession(refreshToken);
  }

  // Always asked, so that a suspension shows; the cached profile only covers an outage
  const backendProfile = await fetchUserProfile(accessToken!);
  const userProfile = buildProfile(claims, backendProfile?.email || '', backendProfile);

  // The broker moved the member: pages and services read the role from the token
  if (refreshToken && userProfile.tier !== tierFromClaims(claims)) {
    const result = await refreshTokens(refreshToken);
    if (result.status === RefreshStatus.OK) return respondWithSession(refreshToken, result.tokens);
  }

  if (isSignedOut(refreshToken)) return signedOutResponse();
  const cached = readCachedProfile(req.cookies.get(PROFILE_COOKIE)?.value, claims);
  if (!backendProfile && cached) return successResponse({ user: cached });
  const res = successResponse({ user: userProfile });
  // Only the profile: this request's token cookies may already be older than the browser's
  setProfileCookie(res, userProfile);
  return res;
}
