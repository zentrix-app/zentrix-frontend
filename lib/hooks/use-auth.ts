'use client';

import { useSyncExternalStore } from 'react';
import { useAuthStore } from '@/lib/stores/auth-store';

function getServerSnapshot() {
  return false;
}

export function useAuth() {
  const store = useAuthStore();
  const isHydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    getServerSnapshot
  );

  return {
    user: store.user,
    isAuthenticated: isHydrated && store.isAuthenticated,
    isLoading: !isHydrated || store.isLoading,
    setUser: store.setUser,
    logout: store.logout,
  };
}