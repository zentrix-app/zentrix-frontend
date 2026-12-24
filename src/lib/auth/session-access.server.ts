import { cookies } from 'next/headers';
import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { AUTH_COOKIES } from './constants';
import { accessFromStatus, SessionAccess } from './session-access';

const DEFAULT_AUTH_PREFIX = '/api/v1/auth';
const CHECK_TIMEOUT_MS = 3000;

/** Asks auth-svc, because a suspended member's token still looks valid until it expires. */
export async function getServerSessionAccess(): Promise<SessionAccess> {
  const token = (await cookies()).get(AUTH_COOKIES.ACCESS_TOKEN)?.value;
  if (!token) return SessionAccess.ACTIVE;
  const { baseUrl, prefix } = SERVICE_CONFIGS.AUTH;
  const res = await fetch(`${baseUrl}${prefix || DEFAULT_AUTH_PREFIX}/me`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
    signal: AbortSignal.timeout(CHECK_TIMEOUT_MS)
  }).catch(() => null);
  return res ? accessFromStatus(res.status) : SessionAccess.ACTIVE;
}
