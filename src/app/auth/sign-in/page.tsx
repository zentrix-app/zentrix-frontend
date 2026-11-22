import { LoginForm } from '@/features/auth/components/login-form';
import { LoginFormSkeleton } from '@/features/auth/components/login-form-skeleton';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('auth.metadata');
  return {
    title: t('signInTitle'),
    description: t('signInDesc')
  };
}

export default function SignInPage() {
  return (
    <div className='flex min-h-dvh w-full items-center justify-center p-4 bg-background'>
      <Suspense fallback={<LoginFormSkeleton />}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
