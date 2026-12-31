import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { describe, expect, it, mock } from 'bun:test';
import { LoginForm } from '@/features/auth/components/login-form';
import { LoginFormSkeleton } from '@/features/auth/components/login-form-skeleton';
import SignInPage, { generateMetadata as generateSignInMetadata } from '@/app/auth/sign-in/page';
import SignUpPage from '@/app/auth/sign-up/page';
import SignInLoading from '@/app/auth/sign-in/loading';
import { AuthProvider } from '@/lib/auth';

// Mock next/navigation
mock.module('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error(`redirect ${url}`);
  },
  useRouter: () => ({
    push: () => {},
    replace: () => {},
    prefetch: () => {}
  }),
  useSearchParams: () => new URLSearchParams()
}));

// Mock next-intl
mock.module('next-intl', () => ({
  useTranslations: (namespace?: string) => (key: string, params?: Record<string, string>) => {
    const translations: Record<string, Record<string, string>> = {
      'auth.login': {
        title: 'Đăng Nhập',
        subtitle: 'Đăng nhập an toàn qua tài khoản Sàn giao dịch để truy cập Zentrix',
        ssoSubmit: 'Đăng nhập với {brand}',
        ssoDefaultSubmit: 'Đăng nhập qua Sàn giao dịch (SSO)',
        ssoRedirecting: 'Đang chuyển hướng tới {brand}...',
        ssoDefaultRedirecting: 'Đang chuyển hướng tới sàn giao dịch...',
        ssoAuthenticating: 'Đang xác thực thông tin tài khoản...',
        ssoFailed: 'Xác thực SSO thất bại',
        ssoRetry: 'Thử lại',
        ssoHint: 'Bạn sẽ nhập mật khẩu trên trang của sàn.'
      }
    };
    let text = (namespace && translations[namespace]?.[key]) || key;
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        text = text.replace(`{${k}}`, v);
      }
    }
    return text;
  }
}));

mock.module('next-intl/server', () => ({
  getTranslations: async (namespace?: string) => (key: string) => {
    const translations: Record<string, Record<string, string>> = {
      'auth.metadata': {
        signInTitle: 'Đăng Nhập | Zentrix',
        signInDesc: 'Đăng nhập vào hệ thống Zentrix'
      }
    };
    return (namespace && translations[namespace]?.[key]) || key;
  }
}));

function renderWithAuth(ui: React.ReactElement): string {
  return ReactDOMServer.renderToString(<AuthProvider>{ui}</AuthProvider>);
}

describe('Auth UI Components & Pages', () => {
  describe('LoginForm', () => {
    it('renders login form properly with broker SSO button and no password fields', () => {
      const html = renderWithAuth(<LoginForm />);
      expect(html).toContain('Đăng Nhập');
      expect(html).toContain('Đăng nhập an toàn qua tài khoản Sàn giao dịch để truy cập Zentrix');
      expect(html).toContain('Đăng nhập qua Sàn giao dịch (SSO)');
      expect(html).not.toContain('type="password"');
      expect(html).not.toContain('type="email"');
      expect(html).not.toContain('Zentrix Admin');
    });

    it('names the exchange, not the Zentrix brand, when the tenant has one', () => {
      const saved = process.env.NEXT_PUBLIC_APP_TENANT;
      process.env.NEXT_PUBLIC_APP_TENANT = 'exness';
      try {
        const html = renderWithAuth(<LoginForm />);
        expect(html).toContain('Đăng nhập với Exness');
        expect(html).not.toContain('Đăng nhập với Zentrix');
      } finally {
        if (saved === undefined) delete process.env.NEXT_PUBLIC_APP_TENANT;
        else process.env.NEXT_PUBLIC_APP_TENANT = saved;
      }
    });
  });

  describe('Pages & Metadata', () => {
    it('renders SignInPage and verifies metadata', async () => {
      const signInMetadata = await generateSignInMetadata();
      expect(signInMetadata.title).toContain('Đăng Nhập');
      const html = renderWithAuth(<SignInPage />);
      expect(html).toContain('Đăng Nhập');
    });

    it.each([
      [{}, '/auth/sign-in'],
      [
        { redirect_url: '/dashboard/wallet?a=1&b=2' },
        '/auth/sign-in?redirect_url=%2Fdashboard%2Fwallet%3Fa%3D1%26b%3D2'
      ]
    ])('sends old sign-up links with %j to %s', async (query, target) => {
      const visit = SignUpPage({ searchParams: Promise.resolve(query) });
      await expect(visit).rejects.toThrow(`redirect ${target}`);
    });
  });

  describe('Auth Skeletons & Loading Routes', () => {
    it('renders LoginFormSkeleton with accessible role and data-slot attributes', () => {
      const html = ReactDOMServer.renderToString(<LoginFormSkeleton />);
      expect(html).toContain('role="status"');
      expect(html).toContain('aria-label="Loading login form"');
      expect(html).toContain('data-slot="skeleton"');
    });

    it('renders SignInLoading page component properly', () => {
      const html = ReactDOMServer.renderToString(<SignInLoading />);
      expect(html).toContain('role="status"');
      expect(html).toContain('aria-label="Loading login form"');
    });
  });
});
