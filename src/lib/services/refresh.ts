const REFRESH_ENDPOINT = '/api/auth/refresh';

// Shared promise across all BaseService instances to prevent Token Rotation collisions
let activeRefreshPromise: Promise<boolean> | null = null;

export async function executeSingleFlightRefresh(): Promise<boolean> {
  if (activeRefreshPromise) {
    return activeRefreshPromise;
  }

  activeRefreshPromise = (async () => {
    try {
      const res = await fetch(REFRESH_ENDPOINT, { method: 'POST' });
      return res.ok;
    } catch {
      return false;
    } finally {
      activeRefreshPromise = null;
    }
  })();

  return activeRefreshPromise;
}
