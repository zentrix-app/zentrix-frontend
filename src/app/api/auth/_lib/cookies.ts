import type { NextResponse } from 'next/server';
import { AUTH_COOKIES, AUTH_EXPIRY } from '@/lib/auth/constants';
import type { AuthTokenBackendResponse, AuthUser } from '@/lib/auth/types';
import { decodeTokenClaims, secondsUntilExpiry } from '@/lib/auth/jwt';

export const ACCESS_COOKIE = AUTH_COOKIES.ACCESS_TOKEN;
export const REFRESH_COOKIE = AUTH_COOKIES.REFRESH_TOKEN;
export const PROFILE_COOKIE = AUTH_COOKIES.USER_PROFILE;

const DEFAULT_ACCESS_MAX_AGE = AUTH_EXPIRY.ACCESS_TOKEN_MAX_AGE;
const DEFAULT_REFRESH_MAX_AGE = AUTH_EXPIRY.REFRESH_TOKEN_MAX_AGE;

const COOKIE_PATH = '/';
const COOKIE_SAME_SITE = 'lax' as const;
const EXPIRED_MAX_AGE = 0;

function baseCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: COOKIE_SAME_SITE,
    path: COOKIE_PATH
  };
}

export function setAuthCookies(
  res: NextResponse,
  accessToken: string,
  refreshToken: string,
  accessExpiresIn: number = DEFAULT_ACCESS_MAX_AGE,
  userProfile?: AuthUser,
  refreshExpiresIn: number = DEFAULT_REFRESH_MAX_AGE
) {
  const base = baseCookieOptions();

  res.cookies.set(ACCESS_COOKIE, accessToken, { ...base, maxAge: accessExpiresIn });
  res.cookies.set(REFRESH_COOKIE, refreshToken, { ...base, maxAge: refreshExpiresIn });

  if (userProfile) {
    setProfileCookie(res, userProfile, refreshExpiresIn);
  }
}

/** Only read server-side by GET /api/auth/me. */
export function setProfileCookie(
  res: NextResponse,
  userProfile: AuthUser,
  maxAge: number = DEFAULT_REFRESH_MAX_AGE
) {
  res.cookies.set(PROFILE_COOKIE, JSON.stringify(userProfile), { ...baseCookieOptions(), maxAge });
}

export function clearAuthCookies(res: NextResponse) {
  const base = baseCookieOptions();
  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE, PROFILE_COOKIE]) {
    res.cookies.set(name, '', { ...base, maxAge: EXPIRED_MAX_AGE });
  }
}

/** Sets session cookies with max-ages derived from each token's own expiry. */
export function setSessionCookies(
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
