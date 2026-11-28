type NavigationMethod = 'assign' | 'replace';

/**
 * Deferred full-page navigation fallback after router.push. Silently ignored
 * in non-browser/test environments.
 */
export function scheduleHardNavigation(
  method: NavigationMethod,
  targetUrl: string,
  delayMs: number
): void {
  if (typeof window === 'undefined') return;
  setTimeout(() => {
    try {
      if (typeof window.location[method] === 'function') {
        window.location[method](targetUrl);
      } else {
        window.location.href = targetUrl;
      }
    } catch {
      // Ignore in non-browser testing environments
    }
  }, delayMs);
}
