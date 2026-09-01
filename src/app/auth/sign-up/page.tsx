import { RegisterForm } from '@/features/auth/components/register-form';
import type { Metadata } from 'next';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: 'Đăng Ký | Zentrix',
  description: 'Tạo tài khoản mới trên Zentrix'
};

export default function SignUpPage() {
  return (
    <div className='flex min-h-screen items-center justify-center p-4 bg-background'>
      <Suspense
        fallback={<div className='text-center text-sm text-muted-foreground'>Loading...</div>}
      >
        <RegisterForm />
      </Suspense>
    </div>
  );
}
