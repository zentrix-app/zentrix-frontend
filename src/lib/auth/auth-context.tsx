'use client';

import { requestLogout } from '@/lib/services/refresh';
import React, { createContext, useContext } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { AuthUser, LoginRequestPayload, RegisterRequestPayload } from './types';
import { sanitizeRedirectUrl } from './redirect';
import { getDefaultDashboardRoute, ROUTES } from '@/config/routes';
import { getQueryClient } from '@/lib/query-client';
import { scheduleHardNavigation } from './hard-navigate';
import type { SessionAccess } from './session-access';
import { useSessionRefresh } from './use-session-refresh';

const LOGIN_HARD_NAV_DELAY_MS = 300;
const LOGOUT_HARD_NAV_DELAY_MS = 150;

export interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  access: SessionAccess;
  login: (payload: LoginRequestPayload) => Promise<boolean>;
  register: (payload: RegisterRequestPayload) => Promise<boolean>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { user, setUser, startSession, isLoading, setIsLoading, access, refreshUser } =
    useSessionRefresh();
  const router = useRouter();
  const t = useTranslations('auth.notifications');

  const login = async (payload: LoginRequestPayload): Promise<boolean> => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || data.success === false) {
        const errorMsg = data?.error?.message || data?.message || t('loginFailed');
        toast.error(errorMsg);
        return false;
      }
      startSession(data.data.user);
      toast.success(t('loginSuccess'));
      const rawRedirectUrl =
        typeof window !== 'undefined'
          ? new URLSearchParams(window.location.search).get('redirect_url')
          : null;
      const defaultRoute = getDefaultDashboardRoute(data.data?.user?.tier);
      const targetUrl = sanitizeRedirectUrl(rawRedirectUrl, defaultRoute);
      router.push(targetUrl);
      router.refresh();
      scheduleHardNavigation('assign', targetUrl, LOGIN_HARD_NAV_DELAY_MS);
      return true;
    } catch {
      toast.error(t('authConnError'));
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (payload: RegisterRequestPayload): Promise<boolean> => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || data.success === false) {
        const errorMsg = data?.error?.message || data?.message || t('registerFailed');
        toast.error(errorMsg);
        return false;
      }
      startSession(data.data.user);
      toast.success(t('registerSuccess'));
      router.push(getDefaultDashboardRoute(data.data?.user?.tier));
      return true;
    } catch {
      toast.error(t('serverConnError'));
      return false;
    } finally {
      setIsLoading(false);
    }
  };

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
        login,
        register,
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
