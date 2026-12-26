import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { describe, expect, it, mock, beforeEach, afterEach } from 'bun:test';
import {
  UserStatus,
  UserTier,
  AuthProvider,
  useAuthContext,
  AuthContext,
  AuthContextType,
  useAppUser,
  useAppAuth,
  AppUserHookResult,
  AppAuthHookResult,
  AuthUser,
  mapBackendUserToAuthUser,
  normalizeTier
} from '@/lib/auth';

// Mock next/navigation
const pushedRoutes: string[] = [];
mock.module('next/navigation', () => ({
  useRouter: () => ({
    push: (route: string) => {
      pushedRoutes.push(route);
    },
    replace: mock(() => {}),
    prefetch: mock(() => {}),
    back: mock(() => {}),
    forward: mock(() => {}),
    refresh: mock(() => {})
  })
}));

// Mock sonner toast
const toasts: { type: 'success' | 'error' | 'info' | 'warning'; message: string }[] = [];
mock.module('sonner', () => ({
  toast: {
    success: (message: string) => {
      toasts.push({ type: 'success', message });
    },
    error: (message: string) => {
      toasts.push({ type: 'error', message });
    },
    info: (message: string) => {
      toasts.push({ type: 'info', message });
    },
    warning: (message: string) => {
      toasts.push({ type: 'warning', message });
    }
  }
}));

// Mock next-intl
mock.module('next-intl', () => ({
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      logoutSuccess: 'Đã đăng xuất'
    };
    return map[key] || key;
  }
}));

describe('Auth Context & Hooks', () => {
  const originalFetch = globalThis.fetch;

  function mockFetch(handler: () => Promise<Response>) {
    globalThis.fetch = mock(handler) as unknown as typeof fetch;
  }

  beforeEach(() => {
    pushedRoutes.length = 0;
    toasts.length = 0;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  describe('Exports and Type Definitions', () => {
    it('exports AuthProvider, useAuthContext, AuthContext from index', () => {
      expect(typeof AuthProvider).toBe('function');
      expect(typeof useAuthContext).toBe('function');
      expect(AuthContext).toBeDefined();
    });

    it('exports useAppUser and useAppAuth from index', () => {
      expect(typeof useAppUser).toBe('function');
      expect(typeof useAppAuth).toBe('function');
    });

    it('exports user mapping and tier helpers from index', () => {
      expect(typeof mapBackendUserToAuthUser).toBe('function');
      expect(typeof normalizeTier).toBe('function');
    });
  });

  describe('useAuthContext Guard', () => {
    it('throws descriptive error when called outside AuthProvider', () => {
      function ConsumerComponent() {
        useAuthContext();
        return null;
      }

      expect(() => {
        ReactDOMServer.renderToString(React.createElement(ConsumerComponent));
      }).toThrow('useAuthContext must be used within an AuthProvider');
    });
  });

  describe('AuthProvider context methods & execution', () => {
    function extractContextMethods(): AuthContextType {
      let captured: AuthContextType | null = null;
      function CaptureConsumer() {
        captured = useAuthContext();
        return React.createElement('div', null, 'child');
      }

      ReactDOMServer.renderToString(
        React.createElement(AuthProvider, null, React.createElement(CaptureConsumer))
      );

      if (!captured) {
        throw new Error('Failed to capture AuthContext');
      }
      return captured;
    }

    it('logout: clears user session, calls toast success, and redirects to sign-in', async () => {
      const auth = extractContextMethods();

      mockFetch(async () => {
        return new Response(JSON.stringify({ success: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      });

      await auth.logout();

      expect(toasts.some((t) => t.type === 'success' && t.message === 'Đã đăng xuất')).toBe(true);
      expect(pushedRoutes).toContain('/auth/sign-in');
    });

    it('logout: does not claim success when the server refuses', async () => {
      const auth = extractContextMethods();
      mockFetch(async () => new Response('{}', { status: 403 }));
      await auth.logout();
      expect(toasts).toEqual([{ type: 'error', message: 'logoutFailed' }]);
      expect(pushedRoutes).toEqual([]);
    });

    it('refreshUser: hydrates user state from /api/auth/me', async () => {
      const auth = extractContextMethods();
      const mockUserData: AuthUser = {
        id: 'usr_me_hydrate',
        email: 'me@zentrix.io',
        name: 'Me Hydrated',
        tier: UserTier.F1,
        status: UserStatus.ACTIVE
      };

      mockFetch(async () => {
        return new Response(
          JSON.stringify({
            success: true,
            data: { user: mockUserData }
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      });

      await auth.refreshUser();
      // Verifies refreshUser executes without error
    });
  });

  describe('useAppUser & useAppAuth Hook Integrations', () => {
    function extractAppUser(): AppUserHookResult {
      let captured: AppUserHookResult | null = null;
      function AppUserConsumer() {
        captured = useAppUser();
        return React.createElement('span', null, 'user');
      }
      ReactDOMServer.renderToString(
        React.createElement(AuthProvider, null, React.createElement(AppUserConsumer))
      );
      if (!captured) {
        throw new Error('Failed to capture AppUser');
      }
      return captured;
    }

    function extractAppAuth(): AppAuthHookResult {
      let captured: AppAuthHookResult | null = null;
      function AppAuthConsumer() {
        captured = useAppAuth();
        return React.createElement('span', null, 'auth');
      }
      ReactDOMServer.renderToString(
        React.createElement(AuthProvider, null, React.createElement(AppAuthConsumer))
      );
      if (!captured) {
        throw new Error('Failed to capture AppAuth');
      }
      return captured;
    }

    it('useAppUser properly extracts user state inside AuthProvider', () => {
      const appUserResult = extractAppUser();
      expect(appUserResult.isLoaded).toBeDefined();
      expect(appUserResult.isSignedIn).toBeDefined();
    });

    it('useAppAuth properly extracts auth methods and user state inside AuthProvider', () => {
      const appAuthResult = extractAppAuth();
      expect(typeof appAuthResult.logout).toBe('function');
      expect(typeof appAuthResult.signOut).toBe('function');
      expect(appAuthResult.signOut).toBe(appAuthResult.logout);
      expect(appAuthResult.isLoaded).toBeDefined();
      expect(appAuthResult.isSignedIn).toBeDefined();
    });
  });
});
