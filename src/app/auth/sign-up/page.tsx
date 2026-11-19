import { RegisterForm } from '@/features/auth/components/register-form';
import { RegisterFormSkeleton } from '@/features/auth/components/register-form-skeleton';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('auth.metadata');
  return {
    title: t('signUpTitle'),
    description: t('signUpDesc')
  };
}

export default function SignUpPage() {
  return (
    <div className='flex min-h-dvh w-full items-center justify-center p-4 bg-background'>
      <Suspense fallback={<RegisterFormSkeleton />}>
        <RegisterForm />
      </Suspense>
    </div>
  );
}
