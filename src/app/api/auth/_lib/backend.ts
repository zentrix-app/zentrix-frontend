import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import type { BackendProfileDto } from '@/lib/auth/types';

const DEFAULT_AUTH_PREFIX = '/api/v1/auth';

export const BACKEND_AUTH_BASE =
  SERVICE_CONFIGS.AUTH.baseUrl + (SERVICE_CONFIGS.AUTH.prefix || DEFAULT_AUTH_PREFIX);

export const BACKEND_PATHS = {
  ME: '/me',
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

const PROFILE_TIMEOUT_MS = 5000;
const REFUSED_STATUSES: ReadonlySet<number> = new Set([401, 403]);

/** auth-svc no longer accepts this session, as opposed to being unreachable. */
export class ProfileRefusedError extends Error {
  constructor(readonly status: number) {
    super(`Profile refused with ${status}`);
    this.name = 'ProfileRefusedError';
  }
}

/** Null when the profile is unavailable; throws ProfileRefusedError on 401 and 403. */
export async function fetchUserProfile(accessToken: string): Promise<BackendProfileDto | null> {
  try {
    const headers = new Headers({ Authorization: `Bearer ${accessToken}` });
    applyApiKey(headers);
    const res = await fetch(backendUrl(BACKEND_PATHS.ME), {
      headers,
      signal: AbortSignal.timeout(PROFILE_TIMEOUT_MS)
    });
    if (REFUSED_STATUSES.has(res.status)) throw new ProfileRefusedError(res.status);
    if (!res.ok) return null;
    const json = await res.json().catch(() => null);
    return json?.data ?? null;
  } catch (err) {
    if (err instanceof ProfileRefusedError) throw err;
    return null;
  }
}
