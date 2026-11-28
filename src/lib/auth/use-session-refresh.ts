'use client';

import { useCallback, useEffect, useState } from 'react';
import type { AuthUser } from './types';

const BACKGROUND_REFRESH_INTERVAL_MS = 10 * 60 * 1000;
const ME_ENDPOINT = '/api/auth/me';
const REFRESH_ENDPOINT = '/api/auth/refresh';
const HTTP_UNAUTHORIZED = 401;

/**
 * Owns the session user state: initial load with refresh-token recovery plus
 * a proactive background refresh to keep the session alive.
 */
export function useSessionRefresh() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      let res = await fetch(ME_ENDPOINT);
      if (res.status === HTTP_UNAUTHORIZED) {
        // Attempt token recovery via refresh token before clearing user session
        const refreshRes = await fetch(REFRESH_ENDPOINT, { method: 'POST' }).catch(() => null);
        if (refreshRes && refreshRes.ok) {
          res = await fetch(ME_ENDPOINT);
        }
      }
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
        const refreshRes = await fetch(REFRESH_ENDPOINT, { method: 'POST' });
        if (refreshRes.ok) {
          const meRes = await fetch(ME_ENDPOINT);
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

  return { user, setUser, isLoading, setIsLoading, refreshUser };
}
