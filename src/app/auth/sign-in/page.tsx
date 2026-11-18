import { LoginForm } from '@/features/auth/components/login-form';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Icons } from '@/components/icons';

export const metadata: Metadata = {
  title: 'Đăng Nhập | Zentrix',
  description: 'Đăng nhập vào hệ thống Zentrix'
};

export default function SignInPage() {
  return (
    <div className='flex min-h-screen items-center justify-center p-4 bg-background'>
      <Suspense
        fallback={
          <div className='flex items-center justify-center p-6'>
            <Icons.spinner className='h-6 w-6 animate-spin text-muted-foreground' />
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </div>
  );
}
