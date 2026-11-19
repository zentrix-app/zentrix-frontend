'use client';

import { useEffect } from 'react';
import { toast } from 'sonner';
import { syncAppBadge } from '@/lib/pwa-badge';
import { useNotificationStore } from '@/features/notifications/utils/store';

export function PwaRegistration() {
  // Synchronize native OS app badge with unread notifications
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const initialUnread = useNotificationStore.getState().unreadCount();
    syncAppBadge(initialUnread);

    const unsubscribe = useNotificationStore.subscribe((state) => {
      const unread = state.notifications.filter((n) => n.status === 'unread').length;
      syncAppBadge(unread);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    // Only register service worker in production or when NEXT_PUBLIC_ENABLE_SW is set
    const isProduction = process.env.NODE_ENV === 'production';
    const isExplicitlyEnabled = process.env.NEXT_PUBLIC_ENABLE_SW === 'true';

    if (!isProduction && !isExplicitlyEnabled) {
      return;
    }

    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!refreshing) {
        refreshing = true;
        window.location.reload();
      }
    });

    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((registration) => {
        // Check for updates periodically
        registration.addEventListener('updatefound', () => {
          const installingWorker = registration.installing;
          if (!installingWorker) return;

          installingWorker.addEventListener('statechange', () => {
            if (installingWorker.state === 'installed' && navigator.serviceWorker.controller) {
              // A new version is available
              toast.info('Bản cập nhật mới đã sẵn sàng!', {
                description: 'Nhấn tải lại để áp dụng các cải tiến mới nhất.',
                duration: 10000,
                action: {
                  label: 'Tải lại',
                  onClick: () => {
                    // ServiceWorker.postMessage does not accept targetOrigin
                    // oxlint-disable-next-line eslint-plugin-unicorn(require-post-message-target-origin)
                    installingWorker.postMessage({ type: 'SKIP_WAITING' });
                  }
                }
              });
            }
          });
        });
      })
      .catch((error) => {
        // Silently capture registration errors without breaking UI
        if (process.env.NODE_ENV !== 'production') {
          console.error('[PWA] Service Worker registration failed:', error);
        }
      });
  }, []);

  return null;
}
