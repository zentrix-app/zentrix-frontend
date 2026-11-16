'use client';

import { useAuthContext } from './auth-context';
import { AuthUser, LoginRequestPayload, RegisterRequestPayload } from './types';

export interface AppUserHookResult {
  user: AuthUser | null;
  isLoaded: boolean;
  isSignedIn: boolean;
}

export interface AppAuthHookResult {
  userId: string | undefined;
  user: AuthUser | null;
  login: (payload: LoginRequestPayload) => Promise<boolean>;
  register: (payload: RegisterRequestPayload) => Promise<boolean>;
  logout: () => Promise<void>;
  signOut: () => Promise<void>;
  isLoaded: boolean;
  isSignedIn: boolean;
  isAuthenticated: boolean;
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
  const { user, login, register, logout, isLoading, isAuthenticated } = useAuthContext();
  return {
    userId: user?.id,
    user,
    login,
    register,
    logout,
    signOut: logout,
    isLoaded: !isLoading,
    isSignedIn: isAuthenticated,
    isAuthenticated
  };
}
