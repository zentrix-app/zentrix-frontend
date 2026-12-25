import { ApiError } from './api-error';
import type { PaginatedResult } from './service-types';

export const EXPORT_PAGE_SIZE = 100;

const HTTP_TOO_MANY_REQUESTS = 429;
const RETRY_WAITS_MS: readonly number[] = [2_000, 5_000, 10_000, 20_000, 30_000];

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function withRateLimitRetry<T>(
  request: () => Promise<T>,
  wait: (ms: number) => Promise<void>
): Promise<T> {
  for (const ms of RETRY_WAITS_MS) {
    try {
      return await request();
    } catch (error) {
      if (!(error instanceof ApiError) || error.statusCode !== HTTP_TOO_MANY_REQUESTS) throw error;
      await wait(ms);
    }
  }
  return request();
}

/**
 * Every row of a newest-first list. A row that arrives meanwhile pushes others to the next page,
 * so repeated keys are dropped. Any failed page fails the whole call: a partial list looks complete.
 */
export async function fetchAllPages<T>(
  loadPage: (page: number) => Promise<PaginatedResult<T>>,
  keyOf: (row: T) => string,
  wait: (ms: number) => Promise<void> = sleep
): Promise<T[]> {
  const rows = new Map<string, T>();
  for (let page = 1; ; page++) {
    const result = await withRateLimitRetry(() => loadPage(page), wait);
    for (const row of result.data) {
      const key = keyOf(row);
      if (!rows.has(key)) rows.set(key, row);
    }
    if (result.data.length === 0 || page >= result.pagination.total_pages) break;
  }
  return [...rows.values()];
}
