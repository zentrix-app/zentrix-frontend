'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { AuthUser, LoginRequestPayload, RegisterRequestPayload } from './types';
import { ROUTES } from '@/config/routes';

export interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginRequestPayload) => Promise<boolean>;
  register: (payload: RegisterRequestPayload) => Promise<boolean>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const refreshUser = useCallback(async () => {
    try {
      let res = await fetch('/api/auth/me');
      if (res.status === 401) {
        // Attempt token recovery via refresh token before clearing user session
        const refreshRes = await fetch('/api/auth/refresh', { method: 'POST' }).catch(() => null);
        if (refreshRes && refreshRes.ok) {
          res = await fetch('/api/auth/me');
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
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || data.success === false) {
        const errorMsg = data?.error?.message || data?.message || 'Đăng nhập không thành công';
        toast.error(errorMsg);
        return false;
      }
      setUser(data.data.user);
      toast.success('Đăng nhập thành công!');
      const rawRedirectUrl =
        typeof window !== 'undefined'
          ? new URLSearchParams(window.location.search).get('redirect_url')
          : null;
      const isValidRedirect =
        rawRedirectUrl &&
        rawRedirectUrl.startsWith('/') &&
        !rawRedirectUrl.startsWith('//') &&
        !rawRedirectUrl.includes('\\');
      const targetUrl = isValidRedirect ? rawRedirectUrl : ROUTES.DASHBOARD.OVERVIEW;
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
      toast.error('Lỗi kết nối máy chủ xác thực');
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
        const errorMsg = data?.error?.message || data?.message || 'Đăng ký không thành công';
        toast.error(errorMsg);
        return false;
      }
      setUser(data.data.user);
      toast.success('Đăng ký tài khoản thành công!');
      router.push(ROUTES.DASHBOARD.OVERVIEW);
      return true;
    } catch {
      toast.error('Lỗi kết nối máy chủ');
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
      toast.success('Đã đăng xuất');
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
