'use client';

import { useAuthContext } from './auth-context';
import type { AuthUser } from './types';

export interface AppUserHookResult {
  user: AuthUser | null;
  isLoaded: boolean;
  isSignedIn: boolean;
}

export interface AppAuthHookResult {
  userId: string | undefined;
  user: AuthUser | null;
  logout: () => Promise<void>;
  signOut: () => Promise<void>;
  isLoaded: boolean;
  isSignedIn: boolean;
  isAuthenticated: boolean;
  refreshUser: () => Promise<void>;
}

export function useAppUser(): AppUserHookResult {
  const { user, isLoading, isAuthenticated } = useAuthContext();
  return {
    user,
    isLoaded: !isLoading,
    isSignedIn: isAuthenticated
  };
}

export function useAppAuth(): AppAuthHookResult {
  const { user, logout, isLoading, isAuthenticated, refreshUser } = useAuthContext();
  return {
    userId: user?.id,
    user,
    logout,
    signOut: logout,
    isLoaded: !isLoading,
    isSignedIn: isAuthenticated,
    isAuthenticated,
    refreshUser
  };
}
