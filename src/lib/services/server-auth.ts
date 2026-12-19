import { cookies } from 'next/headers';
import { AUTH_COOKIES } from '@/lib/auth/constants';
import type { RequestOptions } from './base.service';

// Server fetches to the BFF carry no browser cookies, so forward the caller's token explicitly
export async function getServerAuthRequestOptions(): Promise<RequestOptions> {
  let token: string | undefined;
  try {
    token = (await cookies()).get(AUTH_COOKIES.ACCESS_TOKEN)?.value;
  } catch {
    // Outside a request scope (build, tests): no caller to forward
    return { cache: 'no-store' };
  }
  if (!token) return { cache: 'no-store' };
  return { cache: 'no-store', headers: { Authorization: `Bearer ${token}` } };
}
