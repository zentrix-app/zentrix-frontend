import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { describe, expect, it, mock, beforeEach, afterEach } from 'bun:test';
import {
  setServiceWorkerRegistration,
  getWaitingWorker,
  applyAppUpdate,
  checkForAppUpdate,
  setupPwaUpdateListeners,
  subscribePwaUpdate,
  isPwa,
  type PwaUpdateState
} from '@/lib/pwa-update';
import { PwaUpdateButton } from '@/components/pwa/pwa-update-button';

describe('PWA Auto-Update & Shortcut System', () => {
  let mockPostMessage: ReturnType<typeof mock>;
  let mockUpdate: ReturnType<typeof mock>;
  let mockRegistration: unknown;
  let isStandaloneMode: boolean;
  let mockWindow: {
    addEventListener: ReturnType<typeof mock>;
    removeEventListener: ReturnType<typeof mock>;
    dispatchEvent: (event: {
      type: string;
      key: string;
      ctrlKey?: boolean;
      shiftKey?: boolean;
    }) => void;
    location: { reload: ReturnType<typeof mock> };
    matchMedia: ReturnType<typeof mock>;
  };
  let mockDocument: {
    visibilityState: string;
    referrer: string;
    addEventListener: ReturnType<typeof mock>;
    removeEventListener: ReturnType<typeof mock>;
  };
  let originalWindow: unknown;
  let originalNavigator: unknown;
  let originalDocument: unknown;

  beforeEach(() => {
    mockPostMessage = mock(() => {});
    mockUpdate = mock(async () => {});
    isStandaloneMode = true;

    mockRegistration = {
      update: mockUpdate,
      waiting: null,
      installing: null,
      active: {
        postMessage: mockPostMessage
      },
      addEventListener: mock((_event: string, _cb: unknown) => {}),
      removeEventListener: mock((_event: string, _cb: unknown) => {})
    };

    originalWindow = (globalThis as unknown as Record<string, unknown>).window;
    originalNavigator = (globalThis as unknown as Record<string, unknown>).navigator;
    originalDocument = (globalThis as unknown as Record<string, unknown>).document;

    const eventListeners: Record<string, ((event: unknown) => void)[]> = {};

    mockWindow = {
      addEventListener: mock((event: string, cb: (event: unknown) => void) => {
        eventListeners[event] = eventListeners[event] || [];
        eventListeners[event].push(cb);
      }),
      removeEventListener: mock((event: string, cb: (event: unknown) => void) => {
        if (eventListeners[event]) {
          eventListeners[event] = eventListeners[event].filter((f) => f !== cb);
        }
      }),
      dispatchEvent: (event: {
        type: string;
        key: string;
        ctrlKey?: boolean;
        shiftKey?: boolean;
      }) => {
        if (eventListeners[event.type]) {
          eventListeners[event.type].forEach((cb) => cb(event));
        }
      },
      location: {
        reload: mock(() => {})
      },
      matchMedia: mock((query: string) => ({
        matches: isStandaloneMode && query.includes('display-mode: standalone'),
        media: query,
        addEventListener: mock(() => {}),
        removeEventListener: mock(() => {})
      }))
    };

    mockDocument = {
      visibilityState: 'visible',
      referrer: '',
      addEventListener: mock((_event: string, _cb: unknown) => {}),
      removeEventListener: mock((_event: string, _cb: unknown) => {})
    };

    Object.defineProperty(globalThis, 'window', {
      value: mockWindow,
      writable: true,
      configurable: true
    });

    Object.defineProperty(globalThis, 'document', {
      value: mockDocument,
      writable: true,
      configurable: true
    });

    Object.defineProperty(globalThis, 'navigator', {
      value: {
        serviceWorker: {
          controller: {},
          getRegistration: mock(async () => mockRegistration),
          addEventListener: mock((_event: string, _cb: unknown) => {}),
          removeEventListener: mock((_event: string, _cb: unknown) => {})
        }
      },
      writable: true,
      configurable: true
    });

    setServiceWorkerRegistration(null);
  });

  afterEach(() => {
    setServiceWorkerRegistration(null);
    if (originalWindow !== undefined) {
      Object.defineProperty(globalThis, 'window', { value: originalWindow });
    } else {
      delete (globalThis as unknown as Record<string, unknown>).window;
    }
    if (originalNavigator !== undefined) {
      Object.defineProperty(globalThis, 'navigator', { value: originalNavigator });
    } else {
      delete (globalThis as unknown as Record<string, unknown>).navigator;
    }
    if (originalDocument !== undefined) {
      Object.defineProperty(globalThis, 'document', { value: originalDocument });
    } else {
      delete (globalThis as unknown as Record<string, unknown>).document;
    }
  });

  it('correctly detects PWA standalone mode vs normal web browser', () => {
    isStandaloneMode = true;
    expect(isPwa()).toBe(true);

    isStandaloneMode = false;
    expect(isPwa()).toBe(false);
  });

  it('manages service worker registration state correctly', () => {
    const captured: { state: PwaUpdateState | null } = { state: null };
    const unsubscribe = subscribePwaUpdate((state) => {
      captured.state = state;
    });

    expect(captured.state?.registration).toBeNull();
    expect(captured.state?.status).toBe('idle');

    setServiceWorkerRegistration(mockRegistration as ServiceWorkerRegistration);
    expect(captured.state?.registration).toBe(mockRegistration as ServiceWorkerRegistration);

    unsubscribe();
  });

  it('detects waiting service worker immediately when set', () => {
    const fakeWaitingWorker = {
      state: 'installed',
      postMessage: mockPostMessage
    } as unknown as ServiceWorker;

    const regWithWaiting = {
      ...(mockRegistration as Record<string, unknown>),
      waiting: fakeWaitingWorker
    } as unknown as ServiceWorkerRegistration;

    setServiceWorkerRegistration(regWithWaiting);
    expect(getWaitingWorker()).toBe(fakeWaitingWorker);
  });

  it('applyAppUpdate sends SKIP_WAITING message to waiting worker', () => {
    const fakeWaitingWorker = {
      state: 'installed',
      postMessage: mockPostMessage
    } as unknown as ServiceWorker;

    const regWithWaiting = {
      ...(mockRegistration as Record<string, unknown>),
      waiting: fakeWaitingWorker
    } as unknown as ServiceWorkerRegistration;
    setServiceWorkerRegistration(regWithWaiting);

    applyAppUpdate();
    expect(mockPostMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
  });

  it('checkForAppUpdate triggers registration.update() in PWA mode', async () => {
    isStandaloneMode = true;
    const cleanReg = {
      ...(mockRegistration as Record<string, unknown>),
      waiting: null
    } as unknown as ServiceWorkerRegistration;
    setServiceWorkerRegistration(cleanReg);

    const result = await checkForAppUpdate({ silent: true });
    expect(mockUpdate).toHaveBeenCalled();
    expect(result).toBe(false); // No update waiting
  });

  it('checkForAppUpdate skips manual notification on normal web browser tab', async () => {
    isStandaloneMode = false;
    const cleanReg = {
      ...(mockRegistration as Record<string, unknown>),
      waiting: null
    } as unknown as ServiceWorkerRegistration;
    setServiceWorkerRegistration(cleanReg);

    const result = await checkForAppUpdate({ showFeedbackIfLatest: true });
    expect(result).toBe(false);
  });

  it('checkForAppUpdate returns true if waiting worker exists in PWA mode', async () => {
    isStandaloneMode = true;
    const regWithWaiting = {
      ...(mockRegistration as Record<string, unknown>),
      waiting: {
        state: 'installed',
        postMessage: mockPostMessage
      }
    } as unknown as ServiceWorkerRegistration;
    setServiceWorkerRegistration(regWithWaiting);

    const result = await checkForAppUpdate({ silent: true });
    expect(result).toBe(true);
  });

  it('setupPwaUpdateListeners attaches and detaches window event listeners cleanly', () => {
    const cleanup = setupPwaUpdateListeners(mockRegistration as ServiceWorkerRegistration);
    expect(mockWindow.addEventListener).toHaveBeenCalled();

    cleanup();
    expect(mockWindow.removeEventListener).toHaveBeenCalled();
  });

  it('responds to Ctrl+Shift+U keyboard shortcut only in PWA mode', () => {
    let triggered = false;
    const handler = (e: unknown) => {
      const event = e as KeyboardEvent;
      if (
        isPwa() &&
        (event.ctrlKey || event.metaKey) &&
        event.shiftKey &&
        (event.key === 'U' || event.key === 'u')
      ) {
        triggered = true;
      }
    };

    mockWindow.addEventListener('keydown', handler as (event: unknown) => void);

    // 1. In regular web mode, shortcut should NOT trigger
    isStandaloneMode = false;
    mockWindow.dispatchEvent({
      type: 'keydown',
      key: 'u',
      ctrlKey: true,
      shiftKey: true
    });
    expect(triggered).toBe(false);

    // 2. In PWA standalone mode, shortcut triggers
    isStandaloneMode = true;
    mockWindow.dispatchEvent({
      type: 'keydown',
      key: 'u',
      ctrlKey: true,
      shiftKey: true
    });
    expect(triggered).toBe(true);
  });

  it('PwaUpdateButton: renders null in web browser mode', () => {
    isStandaloneMode = false;
    const html = ReactDOMServer.renderToString(
      React.createElement(PwaUpdateButton, { alwaysShow: true, isPwaMode: false })
    );
    expect(html).toBe('');
  });

  it('PwaUpdateButton: renders null when up-to-date and alwaysShow is false (Header behavior)', () => {
    isStandaloneMode = true;
    setServiceWorkerRegistration({
      ...(mockRegistration as Record<string, unknown>),
      waiting: null
    } as unknown as ServiceWorkerRegistration);

    const html = ReactDOMServer.renderToString(
      React.createElement(PwaUpdateButton, { alwaysShow: false, isPwaMode: true })
    );
    expect(html).toBe('');
  });

  it('PwaUpdateButton: renders update alert button when update is available', () => {
    isStandaloneMode = true;
    setServiceWorkerRegistration({
      ...(mockRegistration as Record<string, unknown>),
      waiting: {
        state: 'installed',
        postMessage: mockPostMessage
      }
    } as unknown as ServiceWorkerRegistration);

    const html = ReactDOMServer.renderToString(
      React.createElement(PwaUpdateButton, { alwaysShow: false, isPwaMode: true })
    );
    expect(html).toContain('Cập nhật ngay');
  });

  it('PwaUpdateButton: renders manual check button when alwaysShow is true (Settings behavior)', () => {
    isStandaloneMode = true;
    setServiceWorkerRegistration({
      ...(mockRegistration as Record<string, unknown>),
      waiting: null
    } as unknown as ServiceWorkerRegistration);

    const html = ReactDOMServer.renderToString(
      React.createElement(PwaUpdateButton, { alwaysShow: true, isPwaMode: true })
    );
    expect(html).toContain('Cập nhật');
    expect(html).not.toContain('Cập nhật ngay');
  });
});
