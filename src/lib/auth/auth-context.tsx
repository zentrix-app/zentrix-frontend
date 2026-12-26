'use client';

import { requestLogout } from '@/lib/services/refresh';
import React, { createContext, useContext } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import type { AuthUser } from './types';
import { ROUTES } from '@/config/routes';
import { getQueryClient } from '@/lib/query-client';
import { scheduleHardNavigation } from './hard-navigate';
import type { SessionAccess } from './session-access';
import { useSessionRefresh } from './use-session-refresh';

const LOGOUT_HARD_NAV_DELAY_MS = 150;

export interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  access: SessionAccess;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { user, setUser, isLoading, setIsLoading, access, refreshUser } = useSessionRefresh();
  const router = useRouter();
  const t = useTranslations('auth.notifications');

  const logout = async () => {
    setIsLoading(true);
    try {
      await requestLogout();
    } catch {
      // The httpOnly cookies are still there, so the user is not signed out
      setIsLoading(false);
      toast.error(t('logoutFailed'));
      return;
    }
    try {
      getQueryClient().clear();
    } catch {
      // Safe fallback in test or non-browser environments
    }
    setUser(null);
    setIsLoading(false);
    toast.success(t('logoutSuccess'));
    router.push(ROUTES.AUTH.SIGN_IN);
    scheduleHardNavigation('replace', ROUTES.AUTH.SIGN_IN, LOGOUT_HARD_NAV_DELAY_MS);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        access,
        logout,
        refreshUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
}
