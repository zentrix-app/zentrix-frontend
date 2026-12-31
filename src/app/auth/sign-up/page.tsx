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
    <Suspense fallback={<RegisterFormSkeleton />}>
      <RegisterForm />
    </Suspense>
  );
}
