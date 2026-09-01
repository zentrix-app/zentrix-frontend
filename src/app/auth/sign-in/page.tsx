import { LoginForm } from '@/features/auth/components/login-form';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Đăng Nhập | Zentrix',
  description: 'Đăng nhập vào hệ thống Zentrix'
};

export default function SignInPage() {
  return (
    <div className='flex min-h-screen items-center justify-center p-4 bg-background'>
      <LoginForm />
    </div>
  );
}
