import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import type { AuthTokenBackendResponse, BackendProfileDto } from '@/lib/auth/types';

const DEFAULT_AUTH_PREFIX = '/api/v1/auth';

export const BACKEND_AUTH_BASE =
  SERVICE_CONFIGS.AUTH.baseUrl + (SERVICE_CONFIGS.AUTH.prefix || DEFAULT_AUTH_PREFIX);

export const BACKEND_PATHS = {
  ME: '/me',
  LOGOUT: '/logout',
  TOKEN_REFRESH: '/token/refresh',
  SSO_AUTHORIZE: '/sso/authorize',
  SSO_CALLBACK: '/sso/callback'
} as const;

export const backendUrl = (path: string) => `${BACKEND_AUTH_BASE}${path}`;

function applyApiKey(headers: Headers) {
  const config = SERVICE_CONFIGS.AUTH;
  if (config.apiKeyHeader && config.apiKey) {
    headers.set(config.apiKeyHeader, config.apiKey);
  }
}

export async function postJson(url: string, payload: unknown) {
  const headers = new Headers({ 'Content-Type': 'application/json' });
  applyApiKey(headers);
  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload)
  });
  const json = await res.json().catch(() => null);
  return { res, json };
}

export function readTokens(json: unknown): AuthTokenBackendResponse | null {
  const data = (json as { data?: Partial<AuthTokenBackendResponse> } | null)?.data;
  if (!data?.access_token || !data?.refresh_token) return null;
  return data as AuthTokenBackendResponse;
}

export async function fetchUserProfile(accessToken: string): Promise<BackendProfileDto | null> {
  try {
    const headers = new Headers({ Authorization: `Bearer ${accessToken}` });
    applyApiKey(headers);
    const res = await fetch(backendUrl(BACKEND_PATHS.ME), { headers });
    if (!res.ok) return null;
    const json = await res.json().catch(() => null);
    return json?.data ?? null;
  } catch {
    return null;
  }
}
