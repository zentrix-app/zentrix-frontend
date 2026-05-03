'use client';

import { useEffect, useState } from 'react';
import { useAuthStore } from '@/lib/stores/auth-store';
import { getRebates, getRebateSummary } from '@/lib/services/rebate-service';
import type { Rebate, RebateSummary } from '@/types/rebate';

export function useRebates() {
  const { user } = useAuthStore();
  const [rebates, setRebates] = useState<Rebate[]>([]);
  const [summary, setSummary] = useState<RebateSummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const token = (user as unknown as { token?: string })?.token;

  useEffect(() => {
    if (!token) return;

    async function fetchData() {
      if (!token) return;
      setIsLoading(true);
      setError(null);
      try {
        const [rebatesData, summaryData] = await Promise.all([
          getRebates(token),
          getRebateSummary(token),
        ]);
        setRebates(rebatesData);
        setSummary(summaryData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch rebates');
      } finally {
        setIsLoading(false);
      }
    }

    fetchData();
  }, [token]);

  return { rebates, summary, isLoading, error };
}