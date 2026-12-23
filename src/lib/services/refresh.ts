const REFRESH_ENDPOINT = '/api/auth/refresh';
const LOGOUT_ENDPOINT = '/api/auth/logout';

// Shared promise across all BaseService instances to prevent Token Rotation collisions
let activeRefreshPromise: Promise<boolean> | null = null;
let isSigningOut = false;

export async function executeSingleFlightRefresh(): Promise<boolean> {
  if (isSigningOut) return false;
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

/** Signs out after a running refresh has settled, so its cookies cannot arrive after they were cleared. */
export async function requestLogout(): Promise<void> {
  isSigningOut = true;
  try {
    await activeRefreshPromise;
    const res = await fetch(LOGOUT_ENDPOINT, { method: 'POST' });
    if (!res.ok) throw new Error(`Sign-out refused: ${res.status}`);
  } finally {
    isSigningOut = false;
  }
}
