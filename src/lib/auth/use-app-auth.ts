'use client';

import { useAuth as useClerkAuth, useUser as useClerkUser } from '@clerk/nextjs';
import { useMemo } from 'react';
import { AuthUser, mapClerkUserToAuthUser } from './types';

export function useAppUser() {
  const { user: clerkUser, isLoaded, isSignedIn } = useClerkUser();

  const user: AuthUser | null = useMemo(() => {
    return mapClerkUserToAuthUser(clerkUser);
  }, [clerkUser]);

  return {
    user,
    isLoaded,
    isSignedIn: !!isSignedIn
  };
}

export function useAppAuth() {
  const { userId, signOut, isLoaded } = useClerkAuth();

  return {
    userId,
    signOut,
    isLoaded
  };
}
