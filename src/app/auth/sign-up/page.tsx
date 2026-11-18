import { RegisterForm } from '@/features/auth/components/register-form';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Icons } from '@/components/icons';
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
    <div className='flex min-h-screen items-center justify-center p-4 bg-background'>
      <Suspense
        fallback={
          <div className='flex items-center justify-center p-6'>
            <Icons.spinner className='h-6 w-6 animate-spin text-muted-foreground' />
          </div>
        }
      >
        <RegisterForm />
      </Suspense>
    </div>
  );
}
