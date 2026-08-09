/**
 * In-memory backend JWT store.
 *
 * Access token lives only in memory — never written to localStorage or sessionStorage.
 * Refresh token is persisted in an httpOnly cookie by the /api/auth/login route handler.
 * On hard reload, useAuthBootstrap() will re-exchange the Clerk session for a fresh JWT.
 */
let _accessToken: string | null = null;

export function setAccessToken(token: string): void {
  _accessToken = token;
}

export function getAccessToken(): string | null {
  return _accessToken;
}

export function clearAccessToken(): void {
  _accessToken = null;
}
