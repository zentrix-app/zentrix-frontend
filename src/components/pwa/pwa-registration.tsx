'use client';

import { useEffect } from 'react';
import { syncAppBadge } from '@/lib/pwa-badge';
import { useNotificationStore } from '@/features/notifications/utils/store';
import {
  setServiceWorkerRegistration,
  setupPwaUpdateListeners,
  showUpdatePrompt
} from '@/lib/pwa-update';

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

    // Always enable global keyboard shortcut listeners (e.g. Ctrl+Shift+U)
    let cleanupListeners: (() => void) | null = null;

    // Only register service worker in production or when NEXT_PUBLIC_ENABLE_SW is set
    const isProduction = process.env.NODE_ENV === 'production';
    const isExplicitlyEnabled = process.env.NEXT_PUBLIC_ENABLE_SW === 'true';

    if (!isProduction && !isExplicitlyEnabled) {
      cleanupListeners = setupPwaUpdateListeners(null);
      return () => {
        cleanupListeners?.();
      };
    }

    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((registration) => {
        setServiceWorkerRegistration(registration);
        cleanupListeners = setupPwaUpdateListeners(registration);

        // If there is already a waiting worker from a previous session, prompt user
        if (registration.waiting) {
          showUpdatePrompt();
        }

        // Listen for newly discovered updates
        registration.addEventListener('updatefound', () => {
          const installingWorker = registration.installing;
          if (!installingWorker) return;

          installingWorker.addEventListener('statechange', () => {
            if (installingWorker.state === 'installed' && navigator.serviceWorker.controller) {
              setServiceWorkerRegistration(registration);
              showUpdatePrompt();
            }
          });
        });
      })
      .catch((error) => {
        if (process.env.NODE_ENV !== 'production') {
          console.error('[PWA] Service Worker registration failed:', error);
        }
      });

    return () => {
      cleanupListeners?.();
    };
  }, []);

  return null;
}
