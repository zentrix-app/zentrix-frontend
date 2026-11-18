import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { describe, expect, it, mock } from 'bun:test';
import { LoginForm } from '@/features/auth/components/login-form';
import { RegisterForm } from '@/features/auth/components/register-form';
import SignInPage, { generateMetadata as generateSignInMetadata } from '@/app/auth/sign-in/page';
import SignUpPage, { generateMetadata as generateSignUpMetadata } from '@/app/auth/sign-up/page';

// Mock auth module
const mockLogin = mock(async () => true);
const mockRegister = mock(async () => true);

mock.module('@/lib/auth', () => ({
  useAppAuth: () => ({
    userId: undefined,
    user: null,
    login: mockLogin,
    register: mockRegister,
    logout: async () => {},
    signOut: async () => {},
    isLoaded: true,
    isSignedIn: false
  })
}));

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

describe('Auth UI Components & Pages', () => {
  describe('LoginForm', () => {
    it('renders login form properly', () => {
      const html = ReactDOMServer.renderToString(<LoginForm />);
      expect(html).toContain('Đăng Nhập');
      expect(html).toContain('name@example.com');
      expect(html).toContain('type="email"');
      expect(html).toContain('type="password"');
      expect(html).toContain('/auth/sign-up');
    });
  });

  describe('RegisterForm', () => {
    it('renders register form properly and detects referral from ?ref=', () => {
      currentSearchParamKey = 'ref';
      currentSearchParamValue = 'myrefcode';
      const html = ReactDOMServer.renderToString(<RegisterForm />);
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
      const html = ReactDOMServer.renderToString(<RegisterForm />);
      expect(html).toContain('PARTNER88');
      expect(html).toContain('Tự động điền từ link');
    });

    it('renders register form properly without referral code', () => {
      currentSearchParamKey = null;
      currentSearchParamValue = null;
      const html = ReactDOMServer.renderToString(<RegisterForm />);
      expect(html).toContain('Đăng Ký Tài Khoản');
      expect(html).not.toContain('Tự động điền từ link');
    });
  });

  describe('Pages & Metadata', () => {
    it('renders SignInPage and verifies metadata', async () => {
      const signInMetadata = await generateSignInMetadata();
      expect(signInMetadata.title).toContain('Đăng Nhập');
      const html = ReactDOMServer.renderToString(<SignInPage />);
      expect(html).toContain('Đăng Nhập');
    });

    it('renders SignUpPage and verifies metadata', async () => {
      const signUpMetadata = await generateSignUpMetadata();
      expect(signUpMetadata.title).toContain('Đăng Ký');
      const html = ReactDOMServer.renderToString(<SignUpPage />);
      expect(html).toContain('Đăng Ký Tài Khoản');
    });
  });
});
