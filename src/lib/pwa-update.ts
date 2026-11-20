'use client';

import * as React from 'react';
import { toast } from 'sonner';

export type PwaUpdateStatus = 'idle' | 'checking' | 'available' | 'updating' | 'up-to-date';

export interface PwaUpdateState {
  status: PwaUpdateStatus;
  registration: ServiceWorkerRegistration | null;
  waitingWorker: ServiceWorker | null;
}

const state: PwaUpdateState = {
  status: 'idle',
  registration: null,
  waitingWorker: null
};

type Listener = (state: PwaUpdateState) => void;
const listeners = new Set<Listener>();

function notify() {
  listeners.forEach((listener) => listener({ ...state }));
}

export function subscribePwaUpdate(listener: Listener): () => void {
  listeners.add(listener);
  listener({ ...state });
  return () => {
    listeners.delete(listener);
  };
}

export function setServiceWorkerRegistration(reg: ServiceWorkerRegistration | null): void {
  state.registration = reg;
  state.waitingWorker = reg?.waiting || null;
  state.status = reg?.waiting ? 'available' : 'idle';
  notify();
}

export function getWaitingWorker(): ServiceWorker | null {
  return state.waitingWorker || state.registration?.waiting || null;
}

export function applyAppUpdate(): void {
  const worker = getWaitingWorker();
  if (worker) {
    state.status = 'updating';
    notify();
    if (typeof toast.loading === 'function') {
      toast.loading('Đang áp dụng bản cập nhật...', { id: 'pwa-updating' });
    }
    // ServiceWorker.postMessage does not accept targetOrigin
    // oxlint-disable-next-line eslint-plugin-unicorn(require-post-message-target-origin)
    worker.postMessage({ type: 'SKIP_WAITING' });
  } else {
    window.location.reload();
  }
}

export function isPwa(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true ||
    document.referrer.startsWith('android-app://')
  );
}

export function useIsPwa(): boolean {
  const [isClientPwa, setIsClientPwa] = React.useState(false);

  React.useEffect(() => {
    setIsClientPwa(isPwa());

    const mql = window.matchMedia('(display-mode: standalone)');
    const onChange = () => setIsClientPwa(isPwa());
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  return isClientPwa;
}

export function showUpdatePrompt(): void {
  // Only display PWA update prompt when running as an installed PWA
  if (!isPwa()) return;

  toast.info('Đã có bản cập nhật mới!', {
    id: 'pwa-update-available',
    description: 'Nhấn "Cập nhật ngay" hoặc bấm Ctrl+Shift+U để tải phiên bản mới nhất.',
    duration: Infinity,
    action: {
      label: 'Cập nhật ngay',
      onClick: () => applyAppUpdate()
    }
  });
}

export async function checkForAppUpdate(options?: {
  showFeedbackIfLatest?: boolean;
  silent?: boolean;
}): Promise<boolean> {
  const { showFeedbackIfLatest = false, silent = false } = options || {};

  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    if (showFeedbackIfLatest && !silent) {
      toast.info('Trình duyệt hiện tại không hỗ trợ Service Worker.');
    }
    return false;
  }

  // PWA update mechanism is only applicable when running as an installed PWA
  if (!isPwa() && showFeedbackIfLatest && !silent) {
    toast.info('Tính năng kiểm tra cập nhật chỉ áp dụng khi sử dụng ứng dụng PWA đã cài đặt.');
    return false;
  }

  // If already an update waiting, prompt immediately
  const existingWaiting = getWaitingWorker();
  if (existingWaiting) {
    state.status = 'available';
    state.waitingWorker = existingWaiting;
    notify();
    showUpdatePrompt();
    return true;
  }

  state.status = 'checking';
  notify();

  let toastId: string | number | undefined;
  if (showFeedbackIfLatest && !silent && typeof toast.loading === 'function') {
    toastId = toast.loading('Đang kiểm tra bản cập nhật mới...');
  }

  try {
    const reg = state.registration || (await navigator.serviceWorker.getRegistration());
    if (!reg) {
      if (toastId && typeof toast.dismiss === 'function') toast.dismiss(toastId);
      if (showFeedbackIfLatest && !silent) {
        toast.info('Ứng dụng đang chạy phiên bản web trực tiếp.');
      }
      state.status = 'idle';
      notify();
      return false;
    }

    state.registration = reg;

    // Trigger update on Service Worker registration
    await reg.update();

    if (toastId && typeof toast.dismiss === 'function') toast.dismiss(toastId);

    if (reg.waiting) {
      state.status = 'available';
      state.waitingWorker = reg.waiting;
      notify();
      showUpdatePrompt();
      return true;
    }

    if (reg.installing) {
      // Worker is currently installing, wait for installed event
      reg.installing.addEventListener('statechange', (e) => {
        const sw = e.target as ServiceWorker;
        if (sw.state === 'installed') {
          state.status = 'available';
          state.waitingWorker = sw;
          notify();
          showUpdatePrompt();
        }
      });
      return true;
    }

    // No updates found - application is up-to-date
    state.status = 'up-to-date';
    notify();
    if (showFeedbackIfLatest && !silent) {
      toast.success('Ứng dụng đang ở phiên bản mới nhất!', {
        description: 'Tất cả tính năng và bản sửa lỗi đã được đồng bộ.',
        duration: 4000
      });
    }

    setTimeout(() => {
      if (state.status === 'up-to-date') {
        state.status = 'idle';
        notify();
      }
    }, 5000);

    return false;
  } catch {
    if (toastId && typeof toast.dismiss === 'function') toast.dismiss(toastId);
    state.status = 'idle';
    notify();
    if (showFeedbackIfLatest && !silent) {
      toast.error('Không thể kiểm tra bản cập nhật lúc này. Vui lòng thử lại sau.');
    }
    return false;
  }
}

export function setupPwaUpdateListeners(
  registration?: ServiceWorkerRegistration | null
): () => void {
  if (typeof window === 'undefined') return () => {};

  if (registration) {
    setServiceWorkerRegistration(registration);
  }

  // 1. Controller change triggers reload
  let refreshing = false;
  const onControllerChange = () => {
    if (!refreshing) {
      refreshing = true;
      window.location.reload();
    }
  };
  navigator.serviceWorker?.addEventListener('controllerchange', onControllerChange);

  // 2. Periodic update check (every 15 minutes) - Only in PWA mode
  const interval = setInterval(
    () => {
      if (isPwa()) {
        void checkForAppUpdate({ silent: true });
      }
    },
    15 * 60 * 1000
  );

  // 3. Check when returning to the tab / PWA (visibility change) - Only in PWA mode
  const onVisibilityChange = () => {
    if (document.visibilityState === 'visible' && isPwa()) {
      void checkForAppUpdate({ silent: true });
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  // 4. Check on window focus - Only in PWA mode
  const onFocus = () => {
    if (isPwa()) {
      void checkForAppUpdate({ silent: true });
    }
  };
  window.addEventListener('focus', onFocus);

  // 5. Check when coming back online - Only in PWA mode
  const onOnline = () => {
    if (isPwa()) {
      void checkForAppUpdate({ silent: true });
    }
  };
  window.addEventListener('online', onOnline);

  // 6. Global keyboard shortcut: Ctrl+Shift+U (or Cmd+Shift+U on Mac) - Only in PWA mode
  const onKeyDown = (e: KeyboardEvent) => {
    if (!isPwa()) return;
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'U' || e.key === 'u')) {
      e.preventDefault();
      void checkForAppUpdate({ showFeedbackIfLatest: true });
    }
  };
  window.addEventListener('keydown', onKeyDown);

  return () => {
    navigator.serviceWorker?.removeEventListener('controllerchange', onControllerChange);
    clearInterval(interval);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('focus', onFocus);
    window.removeEventListener('online', onOnline);
    window.removeEventListener('keydown', onKeyDown);
  };
}

export function usePwaUpdate() {
  const [updateState, setUpdateState] = React.useState<PwaUpdateState>(() => ({ ...state }));

  React.useEffect(() => {
    return subscribePwaUpdate(setUpdateState);
  }, []);

  return {
    status: updateState.status,
    isUpdateAvailable: updateState.status === 'available' || Boolean(updateState.waitingWorker),
    isChecking: updateState.status === 'checking',
    checkUpdate: (showFeedback = true) => checkForAppUpdate({ showFeedbackIfLatest: showFeedback }),
    applyUpdate: applyAppUpdate
  };
}
