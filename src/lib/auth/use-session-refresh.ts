'use client';

import { useCallback, useEffect, useState } from 'react';
import { executeSingleFlightRefresh } from '@/lib/services/refresh';
import { authService } from './service';
import { accessFromStatus, SessionAccess } from './session-access';
import type { AuthUser } from './types';

const BACKGROUND_REFRESH_INTERVAL_MS = 10 * 60 * 1000;
const HTTP_UNAUTHORIZED = 401;

/**
 * Owns the session user state: initial load with refresh-token recovery plus
 * a proactive background refresh to keep the session alive.
 */
export function useSessionRefresh() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [access, setAccess] = useState(SessionAccess.ACTIVE);

  const refreshUser = useCallback(async () => {
    try {
      let session = await authService.getSession();
      if (session.status === HTTP_UNAUTHORIZED) {
        // Attempt token recovery via refresh token before clearing user session
        await executeSingleFlightRefresh();
        // Asked again even then: another tab may have just replaced the cookies
        session = await authService.getSession();
      }
      setAccess(accessFromStatus(session.status));
      setUser(session.user);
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
          const session = await authService.getSession();
          setAccess(accessFromStatus(session.status));
          if (session.user) setUser(session.user);
        }
      } catch {
        // Background refresh failure handled gracefully
      }
    }, BACKGROUND_REFRESH_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [refreshUser]);

  return { user, setUser, isLoading, setIsLoading, access, refreshUser };
}
