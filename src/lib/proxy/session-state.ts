import { AUTH_EXPIRY } from '@/lib/auth/constants';

export interface RefreshedTokens {
  access_token: string;
  refresh_token: string;
}

// Same window as refreshReuseGrace in auth-svc
const REUSE_WINDOW_MS = 10_000;
// Outlives every access token issued before the sign-out
const SIGNED_OUT_MS = AUTH_EXPIRY.ACCESS_TOKEN_MAX_AGE * 1000;

interface SessionState {
  startedAt: Map<string, number>;
  rotated: Map<string, { tokens: RefreshedTokens; expiresAt: number }>;
  signedOut: Map<string, { expiresAt: number }>;
}

// On globalThis because the proxy and the route handlers are separate bundles
const STATE_KEY = Symbol.for('zentrix.session-state');
const globalStore = globalThis as unknown as Record<symbol, SessionState | undefined>;
const state: SessionState = (globalStore[STATE_KEY] ??= {
  startedAt: new Map(),
  rotated: new Map(),
  signedOut: new Map()
});

function dropExpired(entries: Map<string, { expiresAt: number }>): void {
  const now = Date.now();
  for (const [key, { expiresAt }] of entries) {
    if (expiresAt <= now) entries.delete(key);
  }
}

export const runningRefreshes = state.startedAt;

export function rememberRotated(refreshToken: string, tokens: RefreshedTokens): void {
  state.rotated.set(refreshToken, { tokens, expiresAt: Date.now() + REUSE_WINDOW_MS });
}

export function findRotated(refreshToken: string): RefreshedTokens | undefined {
  dropExpired(state.rotated);
  return state.rotated.get(refreshToken)?.tokens;
}

export function isSignedOut(refreshToken: string | undefined): boolean {
  if (!refreshToken) return false;
  const entry = state.signedOut.get(refreshToken);
  return entry !== undefined && entry.expiresAt > Date.now();
}

/** Ends the session here for the token and every pair rotated from or into it; returns those refresh tokens. */
export function markSignedOut(refreshToken: string): string[] {
  const ended = new Set([refreshToken]);
  // A Set visits entries added while iterating, so whole chains are followed
  for (const token of ended) {
    for (const [from, { tokens }] of state.rotated) {
      if (from === token) ended.add(tokens.refresh_token);
      if (tokens.refresh_token === token) ended.add(from);
    }
  }
  dropExpired(state.signedOut);
  for (const token of ended) {
    state.rotated.delete(token);
    state.signedOut.set(token, { expiresAt: Date.now() + SIGNED_OUT_MS });
  }
  return [...ended];
}
