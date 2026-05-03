'use client';

import { useEffect, useState } from 'react';
import { useAuthStore } from '@/lib/stores/auth-store';
import { getUserStats } from '@/lib/services/user-service';
import type { UserStats } from '@/types/user';

export function useDashboardStats() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState<UserStats | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const token = (user as unknown as { token?: string })?.token;

  useEffect(() => {
    if (!token) return;

    async function fetchStats() {
      if (!token) return;
      setIsLoading(true);
      setError(null);
      try {
        const data = await getUserStats(token);
        setStats(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch stats');
      } finally {
        setIsLoading(false);
      }
    }

    fetchStats();
  }, [token]);

  return { stats, isLoading, error };
}