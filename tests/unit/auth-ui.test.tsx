import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { describe, expect, it, mock } from 'bun:test';
import { LoginForm } from '@/features/auth/components/login-form';
import { RegisterForm } from '@/features/auth/components/register-form';
import { LoginFormSkeleton } from '@/features/auth/components/login-form-skeleton';
import { RegisterFormSkeleton } from '@/features/auth/components/register-form-skeleton';
import SignInPage, { generateMetadata as generateSignInMetadata } from '@/app/auth/sign-in/page';
import SignUpPage, { generateMetadata as generateSignUpMetadata } from '@/app/auth/sign-up/page';
import SignInLoading from '@/app/auth/sign-in/loading';
import SignUpLoading from '@/app/auth/sign-up/loading';
import { AuthProvider } from '@/lib/auth';

// Mock next/navigation
mock.module('next/navigation', () => ({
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
        ssoRetry: 'Quay lại trang Đăng nhập',
        ssoHint: 'Khối lượng giao dịch và hoa hồng rebate sẽ được đồng bộ trực tiếp',
        newTraderPrompt: 'Bạn là trader hoặc đối tác mới?',
        exploreBenefits: 'Tìm hiểu quyền lợi hoàn phí'
      },
      'auth.register': {
        title: 'Bắt Đầu với Zentrix',
        subtitle: 'Tự động nhận hoa hồng hoàn phí và xây dựng mạng lưới đối tác F1, F2',
        ssoSubmit: 'Kết nối tài khoản {brand}',
        ssoDefaultSubmit: 'Kết nối tài khoản Sàn (SSO)',
        benefit1Title: 'Hoàn phí tự động',
        benefit1Desc: 'Nhận rebate trực tiếp trên từng lệnh giao dịch hợp lệ',
        benefit2Title: 'Mạng lưới F1, F2 minh bạch',
        benefit2Desc: 'Theo dõi đối tác cấp dưới và nhận hoa hồng chia sẻ theo thời gian thực',
        benefit3Title: 'Rút tiền USDT linh hoạt',
        benefit3Desc: 'Thanh toán an toàn, bảo mật và hỗ trợ ví Web3 đa chuỗi',
        hasAccount: 'Đã từng kết nối sàn?',
        loginNow: 'Đăng nhập ngay'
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
        signInDesc: 'Đăng nhập vào hệ thống Zentrix',
        signUpTitle: 'Bắt Đầu | Zentrix',
        signUpDesc: 'Tạo kết nối tài khoản trên Zentrix'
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
      expect(html).toContain('/auth/sign-up');
      expect(html).toContain('Tìm hiểu quyền lợi hoàn phí');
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

  describe('RegisterForm', () => {
    it('renders register onboarding properly', () => {
      const html = renderWithAuth(<RegisterForm />);
      expect(html).toContain('Bắt Đầu với Zentrix');
      expect(html).toContain('Hoàn phí tự động');
      expect(html).toContain('Mạng lưới F1, F2 minh bạch');
      expect(html).toContain('Rút tiền USDT linh hoạt');
      expect(html).toContain('/auth/sign-in');
    });
  });

  describe('Pages & Metadata', () => {
    it('renders SignInPage and verifies metadata', async () => {
      const signInMetadata = await generateSignInMetadata();
      expect(signInMetadata.title).toContain('Đăng Nhập');
      const html = renderWithAuth(<SignInPage />);
      expect(html).toContain('Đăng Nhập');
    });

    it('renders SignUpPage and verifies metadata', async () => {
      const signUpMetadata = await generateSignUpMetadata();
      expect(signUpMetadata.title).toContain('Bắt Đầu');
      const html = renderWithAuth(<SignUpPage />);
      expect(html).toContain('Bắt Đầu với Zentrix');
    });
  });

  describe('Auth Skeletons & Loading Routes', () => {
    it('renders LoginFormSkeleton with accessible role and data-slot attributes', () => {
      const html = ReactDOMServer.renderToString(<LoginFormSkeleton />);
      expect(html).toContain('role="status"');
      expect(html).toContain('aria-label="Loading login form"');
      expect(html).toContain('data-slot="skeleton"');
      expect(html).toContain('max-w-sm');
    });

    it('renders RegisterFormSkeleton with accessible role and data-slot attributes', () => {
      const html = ReactDOMServer.renderToString(<RegisterFormSkeleton />);
      expect(html).toContain('role="status"');
      expect(html).toContain('aria-label="Loading registration form"');
      expect(html).toContain('data-slot="skeleton"');
      expect(html).toContain('max-w-sm');
    });

    it('renders SignInLoading page component properly', () => {
      const html = ReactDOMServer.renderToString(<SignInLoading />);
      expect(html).toContain('role="status"');
      expect(html).toContain('aria-label="Loading login form"');
    });

    it('renders SignUpLoading page component properly', () => {
      const html = ReactDOMServer.renderToString(<SignUpLoading />);
      expect(html).toContain('role="status"');
      expect(html).toContain('aria-label="Loading registration form"');
    });
  });
});
