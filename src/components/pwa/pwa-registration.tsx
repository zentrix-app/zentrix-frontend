'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { syncAppBadge } from '@/lib/pwa-badge';
import { useNotificationStore } from '@/features/notifications/store';
import { NotificationStatus } from '@/features/notifications/types';

// One id, so a second check replaces the prompt instead of stacking another
const UPDATE_TOAST_ID = 'pwa-update';

export function PwaRegistration() {
  const t = useTranslations('pwa');
  // Synchronize native OS app badge with unread notifications
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const initialUnread = useNotificationStore.getState().unreadCount();
    syncAppBadge(initialUnread);

    const unsubscribe = useNotificationStore.subscribe((state) => {
      const unread = state.notifications.filter(
        (n) => n.status === NotificationStatus.UNREAD
      ).length;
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
    // The first worker also takes control, but this page is already the latest version
    let isFirstInstall = !navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (isFirstInstall) {
        isFirstInstall = false;
        return;
      }
      if (!refreshing) {
        refreshing = true;
        window.location.reload();
      }
    });

    // Stays until answered: missing it would leave the user on the old version
    const promptUpdate = (worker: ServiceWorker) =>
      toast.info(t('updateTitle'), {
        id: UPDATE_TOAST_ID,
        description: t('updateDesc'),
        duration: Infinity,
        action: {
          label: t('reload'),
          onClick: () => {
            // ServiceWorker.postMessage does not accept targetOrigin
            // oxlint-disable-next-line eslint-plugin-unicorn(require-post-message-target-origin)
            worker.postMessage({ type: 'SKIP_WAITING' });
          }
        }
      });

    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((registration) => {
        // Installed during an earlier visit, so `updatefound` does not fire again
        if (registration.waiting && navigator.serviceWorker.controller) {
          promptUpdate(registration.waiting);
        }
        // Check for updates periodically
        registration.addEventListener('updatefound', () => {
          const installingWorker = registration.installing;
          if (!installingWorker) return;

          installingWorker.addEventListener('statechange', () => {
            if (installingWorker.state === 'installed' && navigator.serviceWorker.controller) {
              promptUpdate(installingWorker);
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
  }, [t]);

  return null;
}
