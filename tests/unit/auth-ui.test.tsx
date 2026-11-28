import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { describe, expect, it, mock } from 'bun:test';
import { LoginForm } from '@/features/auth/components/login-form';
import { loginSchema } from '@/features/auth/schema';
import { RegisterForm } from '@/features/auth/components/register-form';
import { LoginFormSkeleton } from '@/features/auth/components/login-form-skeleton';
import { RegisterFormSkeleton } from '@/features/auth/components/register-form-skeleton';
import SignInPage, { generateMetadata as generateSignInMetadata } from '@/app/auth/sign-in/page';
import SignUpPage, { generateMetadata as generateSignUpMetadata } from '@/app/auth/sign-up/page';
import SignInLoading from '@/app/auth/sign-in/loading';
import SignUpLoading from '@/app/auth/sign-up/loading';
import { AuthProvider } from '@/lib/auth';

let currentSearchParamKey: string | null = 'ref';
let currentSearchParamValue: string | null = 'TESTREF1';

// Mock next/navigation
mock.module('next/navigation', () => ({
  useRouter: () => ({
    push: () => {},
    replace: () => {},
    prefetch: () => {}
  }),
  useSearchParams: () => ({
    get: (key: string) => {
      if (key === currentSearchParamKey) return currentSearchParamValue;
      return null;
    }
  })
}));

// Mock next-intl
mock.module('next-intl', () => ({
  useTranslations: (namespace?: string) => (key: string) => {
    const translations: Record<string, Record<string, string>> = {
      'auth.login': {
        title: 'Đăng Nhập',
        subtitle: 'Nhập email và mật khẩu của bạn để truy cập hệ thống',
        emailLabel: 'Email',
        emailPlaceholder: 'name@example.com',
        passwordLabel: 'Mật Khẩu',
        totpLabel: 'Mã xác thực',
        totpPlaceholder: 'Mã 6 chữ số',
        submit: 'Đăng Nhập',
        submitting: 'Đang đăng nhập...',
        noAccount: 'Chưa có tài khoản?',
        registerNow: 'Đăng ký ngay'
      },
      'auth.register': {
        title: 'Đăng Ký Tài Khoản',
        subtitle: 'Tạo tài khoản mới trên nền tảng Zentrix',
        nameLabel: 'Họ và Tên',
        namePlaceholder: 'Nguyen Van A',
        emailLabel: 'Email',
        emailPlaceholder: 'name@example.com',
        passwordLabel: 'Mật Khẩu',
        passwordPlaceholder: 'Ít nhất 8 ký tự',
        referralLabel: 'Mã Giới Thiệu (Không bắt buộc)',
        referralPlaceholder: 'VD: ABC12345',
        autoFilledRef: 'Tự động điền từ link',
        submit: 'Đăng Ký Tài Khoản',
        submitting: 'Đang tạo tài khoản...',
        hasAccount: 'Đã có tài khoản?',
        loginNow: 'Đăng nhập ngay'
      }
    };
    return (namespace && translations[namespace]?.[key]) || key;
  }
}));

mock.module('next-intl/server', () => ({
  getTranslations: async (namespace?: string) => (key: string) => {
    const translations: Record<string, Record<string, string>> = {
      'auth.metadata': {
        signInTitle: 'Đăng Nhập | Zentrix',
        signInDesc: 'Đăng nhập vào hệ thống Zentrix',
        signUpTitle: 'Đăng Ký | Zentrix',
        signUpDesc: 'Tạo tài khoản mới trên Zentrix'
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
    it('renders login form properly', () => {
      const html = renderWithAuth(<LoginForm />);
      expect(html).toContain('Đăng Nhập');
      expect(html).toContain('name@example.com');
      expect(html).toContain('type="email"');
      expect(html).toContain('type="password"');
      expect(html).toContain('/auth/sign-up');
    });

    it('renders a required 6-digit TOTP input', () => {
      const html = renderWithAuth(<LoginForm />);
      expect(html).toContain('Mã xác thực');
      expect(html).toContain('id="totpCode"');
      expect(html).toContain('autoComplete="one-time-code"');
      expect(html).toContain('maxLength="6"');
      expect(html).toContain('inputMode="numeric"');
    });

    it('loginSchema requires exactly six digits for the TOTP code', () => {
      const base = { email: 'admin@zentrix.io', password: 'pw' };
      expect(loginSchema.safeParse({ ...base, totpCode: '123456' }).success).toBe(true);
      for (const totpCode of ['', '12345', '1234567', '12a456']) {
        expect(loginSchema.safeParse({ ...base, totpCode }).success).toBe(false);
      }
    });
  });

  describe('RegisterForm', () => {
    it('renders register form properly and detects referral from ?ref=', () => {
      currentSearchParamKey = 'ref';
      currentSearchParamValue = 'myrefcode';
      const html = renderWithAuth(<RegisterForm />);
      expect(html).toContain('Đăng Ký Tài Khoản');
      expect(html).toContain('Họ và Tên');
      expect(html).toContain('name@example.com');
      expect(html).toContain('Mã Giới Thiệu');
      expect(html).toContain('/auth/sign-in');
      expect(html).toContain('MYREFCODE');
      expect(html).toContain('Tự động điền từ link');
    });

    it('renders register form properly and detects referral from ?referral=', () => {
      currentSearchParamKey = 'referral';
      currentSearchParamValue = 'partner88';
      const html = renderWithAuth(<RegisterForm />);
      expect(html).toContain('PARTNER88');
      expect(html).toContain('Tự động điền từ link');
    });

    it('renders register form properly without referral code', () => {
      currentSearchParamKey = null;
      currentSearchParamValue = null;
      const html = renderWithAuth(<RegisterForm />);
      expect(html).toContain('Đăng Ký Tài Khoản');
      expect(html).not.toContain('Tự động điền từ link');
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
      expect(signUpMetadata.title).toContain('Đăng Ký');
      const html = renderWithAuth(<SignUpPage />);
      expect(html).toContain('Đăng Ký Tài Khoản');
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

    it('renders RegisterFormSkeleton with accessible role and referral space', () => {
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
