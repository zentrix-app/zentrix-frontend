import type { NextRequest, NextResponse } from 'next/server';
import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { AUTH_COOKIES, AUTH_EXPIRY } from '@/lib/auth/constants';
import {
  findRotated,
  isSignedOut,
  markSignedOut,
  rememberRotated,
  runningRefreshes,
  type RefreshedTokens
} from './session-state';

export const ACCESS_TOKEN_COOKIE = AUTH_COOKIES.ACCESS_TOKEN;
export const REFRESH_TOKEN_COOKIE = AUTH_COOKIES.REFRESH_TOKEN;

const DEFAULT_AUTH_PREFIX = '/api/v1/auth';
const REFRESH_TIMEOUT_MS = 8_000;
const POLL_INTERVAL_MS = 25;

export type { RefreshedTokens };

export enum RefreshStatus {
  OK = 'ok',
  // The backend refused the token: it expired, was revoked, or another server just rotated it
  REJECTED = 'rejected',
  // The backend answered 200 without a token pair
  INVALID = 'invalid',
  UNAVAILABLE = 'unavailable'
}

export type RefreshResult =
  | { status: RefreshStatus.OK; tokens: RefreshedTokens }
  | { status: Exclude<RefreshStatus, RefreshStatus.OK> };

function postToAuth(path: string, refreshToken: string): Promise<Response> {
  const { baseUrl, prefix, apiKeyHeader, apiKey } = SERVICE_CONFIGS.AUTH;
  const headers = new Headers({ 'Content-Type': 'application/json' });
  if (apiKeyHeader && apiKey) headers.set(apiKeyHeader, apiKey);
  return fetch(`${baseUrl}${prefix || DEFAULT_AUTH_PREFIX}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ refresh_token: refreshToken }),
    signal: AbortSignal.timeout(REFRESH_TIMEOUT_MS)
  });
}

async function requestRefresh(refreshToken: string): Promise<RefreshResult> {
  try {
    const res = await postToAuth('/token/refresh', refreshToken);
    if (!res.ok) {
      return { status: res.status < 500 ? RefreshStatus.REJECTED : RefreshStatus.UNAVAILABLE };
    }
    const tokens = (await res.json().catch(() => null))?.data;
    return tokens?.access_token && tokens?.refresh_token
      ? { status: RefreshStatus.OK, tokens }
      : { status: RefreshStatus.INVALID };
  } catch {
    return { status: RefreshStatus.UNAVAILABLE };
  }
}

function isRefreshing(refreshToken: string): boolean {
  const startedAt = runningRefreshes.get(refreshToken);
  return startedAt !== undefined && Date.now() - startedAt < REFRESH_TIMEOUT_MS;
}

/**
 * Rotates a refresh token once: parallel requests with the same token get the same new pair.
 * Waiting polls instead of sharing a promise, which Cloudflare Workers forbids across requests.
 */
export async function refreshTokens(refreshToken: string): Promise<RefreshResult> {
  for (;;) {
    if (isSignedOut(refreshToken)) return { status: RefreshStatus.REJECTED };
    const tokens = findRotated(refreshToken);
    if (tokens) return { status: RefreshStatus.OK, tokens };
    if (!isRefreshing(refreshToken)) break;
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }

  runningRefreshes.set(refreshToken, Date.now());
  try {
    const result = await requestRefresh(refreshToken);
    if (result.status !== RefreshStatus.OK) return result;
    if (isSignedOut(refreshToken)) {
      // The user signed out while auth-svc was rotating: the new pair must not reach the browser
      await signOut(result.tokens.refresh_token);
      return { status: RefreshStatus.REJECTED };
    }
    rememberRotated(refreshToken, result.tokens);
    return result;
  } finally {
    runningRefreshes.delete(refreshToken);
  }
}

/** Ends the session: marked here first, then every related refresh token is revoked in auth-svc. */
export async function signOut(refreshToken: string): Promise<void> {
  const ended = markSignedOut(refreshToken);
  await Promise.allSettled(ended.map((token) => postToAuth('/logout', token)));
}

/** Request headers whose cookies carry the new pair, so this same request is already signed in. */
export function withRefreshedCookies(req: NextRequest, tokens: RefreshedTokens): Headers {
  const cookies = new Map(req.cookies.getAll().map(({ name, value }) => [name, value]));
  cookies.set(ACCESS_TOKEN_COOKIE, tokens.access_token);
  cookies.set(REFRESH_TOKEN_COOKIE, tokens.refresh_token);
  const headers = new Headers(req.headers);
  headers.set(
    'cookie',
    Array.from(cookies, ([name, value]) => `${name}=${encodeURIComponent(value)}`).join('; ')
  );
  return headers;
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
