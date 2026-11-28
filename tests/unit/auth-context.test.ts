import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { describe, expect, it, mock, beforeEach, afterEach } from 'bun:test';
import {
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
  normalizeTier,
  loginErrorKey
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
      loginSuccess: 'Đăng nhập thành công!',
      loginFailed: 'Đăng nhập không thành công',
      invalidCredentials: 'Thông tin đăng nhập không đúng',
      accountLocked: 'Tài khoản đã bị khóa',
      authConnError: 'Lỗi kết nối máy chủ xác thực',
      registerSuccess: 'Đăng ký tài khoản thành công!',
      registerFailed: 'Đăng ký không thành công',
      serverConnError: 'Lỗi kết nối máy chủ',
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

    it('login: handles successful login, displays success toast and redirects to dashboard', async () => {
      const auth = extractContextMethods();
      const mockUserData: AuthUser = {
        id: 'usr_login_100',
        email: 'trader@zentrix.io',
        name: 'Trader VIP',
        tier: 'F0',
        status: 'active'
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

      const success = await auth.login({
        email: 'trader@zentrix.io',
        password: 'password123',
        totpCode: '123456'
      });

      expect(success).toBe(true);
      expect(toasts.some((t) => t.type === 'success' && t.message.includes('thành công'))).toBe(
        true
      );
      expect(pushedRoutes).toContain('/dashboard/overview');
    });

    it('login: redirects to valid internal redirect_url when provided in query param', async () => {
      const originalWindow = globalThis.window;
      // @ts-expect-error mock window for redirect testing
      globalThis.window = { location: { search: '?redirect_url=%2Fdashboard%2Fsetting' } };

      try {
        const auth = extractContextMethods();
        const mockUserData: AuthUser = {
          id: 'usr_login_101',
          email: 'trader@zentrix.io',
          name: 'Trader VIP',
          tier: 'F0',
          status: 'active'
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

        const success = await auth.login({
          email: 'trader@zentrix.io',
          password: 'password123',
          totpCode: '123456'
        });

        expect(success).toBe(true);
        expect(pushedRoutes).toContain('/dashboard/setting');
      } finally {
        globalThis.window = originalWindow;
      }
    });

    it('login: prevents open redirect when protocol-relative or backslash url is provided', async () => {
      const originalWindow = globalThis.window;
      // @ts-expect-error mock window for redirect testing
      globalThis.window = { location: { search: '?redirect_url=//evil.com/phish' } };

      try {
        const auth = extractContextMethods();
        const mockUserData: AuthUser = {
          id: 'usr_login_102',
          email: 'trader@zentrix.io',
          name: 'Trader VIP',
          tier: 'F0',
          status: 'active'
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

        const success = await auth.login({
          email: 'trader@zentrix.io',
          password: 'password123',
          totpCode: '123456'
        });

        expect(success).toBe(true);
        expect(pushedRoutes).toContain('/dashboard/overview');
        expect(pushedRoutes).not.toContain('//evil.com/phish');
      } finally {
        globalThis.window = originalWindow;
      }
    });

    it('login: sends the TOTP code as totp_code to the BFF', async () => {
      const auth = extractContextMethods();
      let sentBody: Record<string, unknown> = {};
      globalThis.fetch = mock(async (_url: string | URL | Request, init?: RequestInit) => {
        sentBody = JSON.parse(String(init?.body ?? '{}'));
        return new Response(JSON.stringify({ success: true, data: { user: { id: 'a' } } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      }) as unknown as typeof fetch;

      await auth.login({ email: 'admin@zentrix.io', password: 'pw', totpCode: '654321' });

      expect(sentBody).toEqual({ email: 'admin@zentrix.io', password: 'pw', totp_code: '654321' });
    });

    it('login: shows one generic message for any credential failure, never the server text', async () => {
      const auth = extractContextMethods();

      mockFetch(async () => {
        return new Response(
          JSON.stringify({
            success: false,
            error: { message: 'Sai mật khẩu tài khoản', code: 'INVALID_CREDENTIALS' }
          }),
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        );
      });

      const success = await auth.login({
        email: 'trader@zentrix.io',
        password: 'wrongpassword',
        totpCode: '123456'
      });

      expect(success).toBe(false);
      expect(toasts).toContainEqual({ type: 'error', message: 'Thông tin đăng nhập không đúng' });
      expect(toasts.some((t) => t.message === 'Sai mật khẩu tài khoản')).toBe(false);
      expect(pushedRoutes).not.toContain('/dashboard/overview');
    });

    it('refreshUser({ referral: true }) asks /me to reload the link status', async () => {
      const auth = extractContextMethods();
      const urls: string[] = [];
      globalThis.fetch = mock(async (url: string | URL | Request) => {
        urls.push(url.toString());
        return new Response(JSON.stringify({ success: true, data: { user: { id: 'u' } } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      }) as unknown as typeof fetch;

      await auth.refreshUser({ referral: true });
      await auth.refreshUser();

      expect(urls).toEqual(['/api/auth/me?refresh=referral', '/api/auth/me']);
    });

    it('loginErrorKey maps locked accounts and falls back to a generic error', () => {
      expect(loginErrorKey('INVALID_CREDENTIALS')).toBe('invalidCredentials');
      expect(loginErrorKey('ACCOUNT_LOCKED')).toBe('accountLocked');
      expect(loginErrorKey('AUTH_FAILED')).toBe('loginFailed');
      expect(loginErrorKey(undefined)).toBe('loginFailed');
    });

    it('login: handles network exception gracefully and returns false', async () => {
      const auth = extractContextMethods();

      mockFetch(async () => {
        throw new Error('Network timeout');
      });

      const success = await auth.login({
        email: 'trader@zentrix.io',
        password: 'password123',
        totpCode: '123456'
      });

      expect(success).toBe(false);
      expect(toasts.some((t) => t.type === 'error' && t.message.includes('Lỗi kết nối'))).toBe(
        true
      );
    });

    it('register: handles successful registration, displays toast, and redirects', async () => {
      const auth = extractContextMethods();
      const mockUserData: AuthUser = {
        id: 'usr_reg_200',
        email: 'newuser@zentrix.io',
        name: 'New Trader',
        tier: 'F2',
        status: 'active',
        referralCode: 'REF_999',
        referralStatus: 'linked'
      };

      mockFetch(async () => {
        return new Response(
          JSON.stringify({
            success: true,
            data: { user: mockUserData }
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } }
        );
      });

      const success = await auth.register({
        name: 'New Trader',
        email: 'newuser@zentrix.io',
        password: 'securePassword123',
        referralCode: 'REF_999'
      });

      expect(success).toBe(true);
      expect(toasts.some((t) => t.type === 'success' && t.message.includes('thành công'))).toBe(
        true
      );
      expect(pushedRoutes).toContain('/dashboard/overview');
    });

    it('register: handles failed registration and displays error toast', async () => {
      const auth = extractContextMethods();

      mockFetch(async () => {
        return new Response(
          JSON.stringify({
            success: false,
            message: 'Email đã tồn tại trong hệ thống'
          }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      });

      const success = await auth.register({
        name: 'Existing Trader',
        email: 'existing@zentrix.io',
        password: 'password123'
      });

      expect(success).toBe(false);
      expect(
        toasts.some((t) => t.type === 'error' && t.message === 'Email đã tồn tại trong hệ thống')
      ).toBe(true);
    });

    it('register: handles network exception during registration', async () => {
      const auth = extractContextMethods();

      mockFetch(async () => {
        throw new Error('Connection refused');
      });

      const success = await auth.register({
        name: 'Test',
        email: 'test@zentrix.io',
        password: 'password123'
      });

      expect(success).toBe(false);
      expect(toasts.some((t) => t.type === 'error' && t.message.includes('Lỗi kết nối'))).toBe(
        true
      );
    });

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

    it('refreshUser: hydrates user state from /api/auth/me', async () => {
      const auth = extractContextMethods();
      const mockUserData: AuthUser = {
        id: 'usr_me_hydrate',
        email: 'me@zentrix.io',
        name: 'Me Hydrated',
        tier: 'F1',
        status: 'active'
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
      expect(typeof appAuthResult.login).toBe('function');
      expect(typeof appAuthResult.register).toBe('function');
      expect(typeof appAuthResult.logout).toBe('function');
      expect(typeof appAuthResult.signOut).toBe('function');
      expect(appAuthResult.signOut).toBe(appAuthResult.logout);
      expect(appAuthResult.isLoaded).toBeDefined();
      expect(appAuthResult.isSignedIn).toBeDefined();
    });
  });
});
