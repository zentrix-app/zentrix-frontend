'use client';

// ============================================================
// ZENTRIX CRM - Auth Bootstrap Hook
// Exchanges Clerk session token for backend JWT on sign-in
// ============================================================

import { useEffect, useRef } from 'react';
import { useAuth } from '@clerk/nextjs';
import { useQueryClient } from '@tanstack/react-query';
import { loginWithClerkToken } from '@/features/auth/api/auth-api';
import { setAccessToken, clearAccessToken } from '@/lib/auth-token';
import { authKeys } from '@/features/auth/api/auth-api';

/**
 * useAuthBootstrap — must be rendered inside a Clerk-aware layout.
 *
 * On first mount (or when the Clerk session changes), this hook:
 * 1. Gets the current Clerk session token
 * 2. Posts it to POST /api/auth/login to exchange for a backend JWT
 * 3. Stores the accessToken in-memory (auth-token.ts)
 * 4. The proxy route handler reads the JWT from the httpOnly cookie
 *    set by the login response for subsequent server-side requests
 *
 * On sign-out, clears the in-memory token and React Query cache.
 */
export function useAuthBootstrap(): void {
  const { isSignedIn, isLoaded, getToken } = useAuth();
  const queryClient = useQueryClient();
  const bootstrappedRef = useRef(false);

  useEffect(() => {
    if (!isLoaded) return;

    if (isSignedIn && !bootstrappedRef.current) {
      bootstrappedRef.current = true;

      (async () => {
        try {
          const clerkToken = await getToken();
          if (!clerkToken) return;

          const result = await loginWithClerkToken(clerkToken);
          setAccessToken(result.accessToken);

          // Pre-populate the auth/me cache with data returned by login
          queryClient.setQueryData(authKeys.me(), result.user);
        } catch (err) {
          console.error('[useAuthBootstrap] Failed to exchange Clerk token:', err);
          clearAccessToken();
        }
      })();
    }

    if (!isSignedIn && bootstrappedRef.current) {
      bootstrappedRef.current = false;
      clearAccessToken();
      queryClient.clear();
    }
  }, [isSignedIn, isLoaded, getToken, queryClient]);
}
