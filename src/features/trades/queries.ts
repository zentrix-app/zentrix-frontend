import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { tradeKeys } from '@/lib/query-keys';
import { DEFAULT_EARNINGS_DAYS } from './constants';
import type { EarningsSummary } from './earnings-types';
import { tradesService } from './service';

/** `initial` is what the server loaded for the default period. */
export function useEarningsSummary(
  userId: string | undefined,
  days: number,
  initial: EarningsSummary | null
) {
  return useQuery<EarningsSummary>({
    queryKey: tradeKeys.earnings(userId, days),
    queryFn: ({ signal }) => tradesService.getEarningsSummary(days, { signal }),
    initialData: days === DEFAULT_EARNINGS_DAYS ? (initial ?? undefined) : undefined,
    placeholderData: keepPreviousData
  });
}
