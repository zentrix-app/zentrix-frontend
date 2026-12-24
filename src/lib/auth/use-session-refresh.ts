'use client';

import { useCallback, useEffect, useState } from 'react';
import { executeSingleFlightRefresh } from '@/lib/services/refresh';
import { accessFromStatus, SessionAccess } from './session-access';
import type { AuthUser } from './types';

const BACKGROUND_REFRESH_INTERVAL_MS = 10 * 60 * 1000;
const ME_ENDPOINT = '/api/auth/me';
const HTTP_UNAUTHORIZED = 401;

/**
 * Owns the session user state: initial load with refresh-token recovery plus
 * a proactive background refresh to keep the session alive.
 */
export function useSessionRefresh() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [access, setAccess] = useState(SessionAccess.ACTIVE);

  /** A new sign-in also lifts the refusal that the sign-in page got from /me. */
  const startSession = useCallback((next: AuthUser) => {
    setUser(next);
    setAccess(SessionAccess.ACTIVE);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      let res = await fetch(ME_ENDPOINT);
      if (res.status === HTTP_UNAUTHORIZED) {
        // Attempt token recovery via refresh token before clearing user session
        await executeSingleFlightRefresh();
        // Asked again even then: another tab may have just replaced the cookies
        res = await fetch(ME_ENDPOINT);
      }
      setAccess(accessFromStatus(res.status));
      if (res.ok) {
        const data = await res.json().catch(() => null);
        if (data?.data?.user) {
          setUser(data.data.user);
          return;
        }
      }
      setUser(null);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();

    const interval = setInterval(async () => {
      try {
        if (await executeSingleFlightRefresh()) {
          const meRes = await fetch(ME_ENDPOINT);
          setAccess(accessFromStatus(meRes.status));
          if (meRes.ok) {
            const data = await meRes.json().catch(() => null);
            if (data?.data?.user) {
              setUser(data.data.user);
            }
          }
        }
      } catch {
        // Background refresh failure handled gracefully
      }
    }, BACKGROUND_REFRESH_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [refreshUser]);

  return { user, setUser, startSession, isLoading, setIsLoading, access, refreshUser };
}
