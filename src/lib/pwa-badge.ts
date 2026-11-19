/**
 * Synchronizes the native operating system app badge with unread counts.
 * Uses the Web Badging API (`navigator.setAppBadge` / `navigator.clearAppBadge`),
 * which updates badge numbers on mobile home screen icons and desktop taskbar/dock.
 */
export async function syncAppBadge(count: number): Promise<void> {
  if (typeof navigator === 'undefined') return;

  try {
    if ('setAppBadge' in navigator && typeof navigator.setAppBadge === 'function') {
      if (count > 0) {
        await navigator.setAppBadge(count);
      } else {
        await navigator.clearAppBadge();
      }
    }
  } catch {
    // Badging API may be ignored by OS or require permission; fail silently
  }
}

export async function clearAppBadge(): Promise<void> {
  if (typeof navigator === 'undefined') return;

  try {
    if ('clearAppBadge' in navigator && typeof navigator.clearAppBadge === 'function') {
      await navigator.clearAppBadge();
    }
  } catch {
    // Silently ignore if clearAppBadge fails
  }
}
