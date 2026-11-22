import { describe, expect, it, beforeEach } from 'bun:test';
import { syncAppBadge, clearAppBadge } from '@/lib/pwa-badge';

describe('PWA Badging API Helper', () => {
  let badgeValue: number | undefined;
  let cleared = false;

  beforeEach(() => {
    badgeValue = undefined;
    cleared = false;

    // Mock navigator.setAppBadge & clearAppBadge
    Object.defineProperty(globalThis, 'navigator', {
      value: {
        setAppBadge: async (count: number) => {
          badgeValue = count;
        },
        clearAppBadge: async () => {
          cleared = true;
          badgeValue = undefined;
        }
      },
      writable: true,
      configurable: true
    });
  });

  it('sets app badge when count > 0', async () => {
    await syncAppBadge(5);
    expect(badgeValue).toBe(5);
    expect(cleared).toBe(false);
  });

  it('clears app badge when count is 0', async () => {
    await syncAppBadge(0);
    expect(cleared).toBe(true);
    expect(badgeValue).toBeUndefined();
  });

  it('clears app badge when count is negative', async () => {
    await syncAppBadge(-1);
    expect(cleared).toBe(true);
    expect(badgeValue).toBeUndefined();
  });

  it('explicitly calls clearAppBadge', async () => {
    await syncAppBadge(3);
    expect(badgeValue).toBe(3);
    await clearAppBadge();
    expect(cleared).toBe(true);
    expect(badgeValue).toBeUndefined();
  });
});
