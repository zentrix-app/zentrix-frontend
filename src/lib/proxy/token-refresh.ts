import type { NextResponse } from 'next/server';
import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { AUTH_COOKIES, AUTH_EXPIRY } from '@/lib/auth';

export const ACCESS_TOKEN_COOKIE = AUTH_COOKIES.ACCESS_TOKEN;
export const REFRESH_TOKEN_COOKIE = AUTH_COOKIES.REFRESH_TOKEN;

const DEFAULT_AUTH_PREFIX = '/api/v1/auth';

export interface RefreshedTokens {
  access_token: string;
  refresh_token: string;
}

export async function attemptSilentTokenRefresh(
  refreshToken: string
): Promise<RefreshedTokens | null> {
  try {
    const authBase =
      SERVICE_CONFIGS.AUTH.baseUrl + (SERVICE_CONFIGS.AUTH.prefix || DEFAULT_AUTH_PREFIX);
    const refreshRes = await fetch(`${authBase}/token/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken })
    });

    if (refreshRes.ok) {
      const json = await refreshRes.json().catch(() => null);
      const newTokens = json?.data;
      if (newTokens?.access_token && newTokens?.refresh_token) {
        return newTokens;
      }
    }
  } catch {
    // Silent token refresh fallback
  }
  return null;
}

/** Writes the rotated token pair onto the response as httpOnly cookies. */
export function applyRefreshedTokens(res: NextResponse, tokens: RefreshedTokens): NextResponse {
  const base = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/'
  };
  res.cookies.set(ACCESS_TOKEN_COOKIE, tokens.access_token, {
    ...base,
    maxAge: AUTH_EXPIRY.ACCESS_TOKEN_MAX_AGE
  });
  res.cookies.set(REFRESH_TOKEN_COOKIE, tokens.refresh_token, {
    ...base,
    maxAge: AUTH_EXPIRY.REFRESH_TOKEN_MAX_AGE
  });
  return res;
}
