'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { AuthUser, LoginRequestPayload, RegisterRequestPayload } from './types';
import { sanitizeRedirectUrl } from './redirect';
import { LoginErrorCode, PROFILE_REFRESH } from './constants';
import { ROUTES } from '@/config/routes';

export interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginRequestPayload) => Promise<boolean>;
  register: (payload: RegisterRequestPayload) => Promise<boolean>;
  logout: () => Promise<void>;
  refreshUser: (options?: RefreshUserOptions) => Promise<void>;
}

export interface RefreshUserOptions {
  // Reload the referral link status from wallet-svc (e.g. right after linking)
  referral?: boolean;
}

// i18n keys (auth.notifications) per BFF login error code; anything else is generic
const LOGIN_ERROR_KEYS = new Map<string, 'invalidCredentials' | 'accountLocked'>([
  [LoginErrorCode.INVALID_CREDENTIALS, 'invalidCredentials'],
  [LoginErrorCode.ACCOUNT_LOCKED, 'accountLocked']
]);

export function loginErrorKey(
  code: unknown
): 'invalidCredentials' | 'accountLocked' | 'loginFailed' {
  return (typeof code === 'string' && LOGIN_ERROR_KEYS.get(code)) || 'loginFailed';
}

export const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const t = useTranslations('auth.notifications');

  const refreshUser = useCallback(async (options?: RefreshUserOptions) => {
    const meUrl = options?.referral
      ? `/api/auth/me?${PROFILE_REFRESH.PARAM}=${PROFILE_REFRESH.REFERRAL}`
      : '/api/auth/me';
    try {
      let res = await fetch(meUrl);
      if (res.status === 401) {
        // Attempt token recovery via refresh token before clearing user session
        const refreshRes = await fetch('/api/auth/refresh', { method: 'POST' }).catch(() => null);
        if (refreshRes && refreshRes.ok) {
          res = await fetch(meUrl);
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

    // Proactive background silent refresh every 10 minutes to keep session active while working
    const interval = setInterval(
      async () => {
        try {
          const refreshRes = await fetch('/api/auth/refresh', { method: 'POST' });
          if (refreshRes.ok) {
            const meRes = await fetch('/api/auth/me');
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
      },
      10 * 60 * 1000
    );

    return () => clearInterval(interval);
  }, [refreshUser]);

  const login = async (payload: LoginRequestPayload): Promise<boolean> => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: payload.email,
          password: payload.password,
          totp_code: payload.totpCode
        })
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || data.success === false) {
        toast.error(t(loginErrorKey(data?.error?.code)));
        return false;
      }
      setUser(data.data.user);
      toast.success(t('loginSuccess'));
      const rawRedirectUrl =
        typeof window !== 'undefined'
          ? new URLSearchParams(window.location.search).get('redirect_url')
          : null;
      const targetUrl = sanitizeRedirectUrl(rawRedirectUrl, ROUTES.DASHBOARD.OVERVIEW);
      router.push(targetUrl);
      router.refresh();
      if (typeof window !== 'undefined') {
        setTimeout(() => {
          try {
            if (typeof window.location.assign === 'function') {
              window.location.assign(targetUrl);
            } else {
              window.location.href = targetUrl;
            }
          } catch {
            // Ignore in non-browser testing environments
          }
        }, 300);
      }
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
      setUser(data.data.user);
      toast.success(t('registerSuccess'));
      router.push(ROUTES.DASHBOARD.OVERVIEW);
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
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore logout network failure to clear client state
    } finally {
      setUser(null);
      setIsLoading(false);
      toast.success(t('logoutSuccess'));
      router.push(ROUTES.AUTH.SIGN_IN);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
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
