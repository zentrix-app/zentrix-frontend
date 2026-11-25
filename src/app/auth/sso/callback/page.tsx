'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { ROUTES } from '@/config/routes';
import { verifySSOCallback } from '@/features/auth/services/sso.service';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

function SSOCallbackHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const t = useTranslations('auth');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const error = searchParams.get('error');
    const errorDescription = searchParams.get('error_description');

    if (error) {
      void fetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
      setErrorMsg(errorDescription || error || t('login.ssoFailed'));
      return;
    }

    if (!code || !state) {
      void fetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
      setErrorMsg(t('login.ssoFailed'));
      return;
    }

    let isMounted = true;

    async function handleExchange() {
      try {
        await verifySSOCallback(code as string, state as string);
        if (!isMounted) return;
        toast.success(t('notifications.loginSuccess'));
        // Use full page reload to refresh cookies and Server Components
        window.location.href = ROUTES.DASHBOARD.OVERVIEW;
      } catch (err) {
        if (!isMounted) return;
        void fetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
        const msg = err instanceof Error ? err.message : t('login.ssoFailed');
        setErrorMsg(msg);
        toast.error(msg);
      }
    }

    handleExchange();

    return () => {
      isMounted = false;
    };
  }, [searchParams, router, t]);

  if (errorMsg) {
    return (
      <div className='flex min-h-screen flex-col items-center justify-center p-4 text-center'>
        <div className='bg-z-card border-z-line w-full max-w-md rounded-2xl border p-6 shadow-lg'>
          <div className='mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive'>
            <Icons.warning size={24} />
          </div>
          <h2 className='text-lg font-bold'>{t('login.ssoFailed')}</h2>
          <p className='text-z-muted mt-2 text-sm'>{errorMsg}</p>
          <Button asChild className='mt-6 w-full' variant='default'>
            <Link href={ROUTES.AUTH.SIGN_IN}>{t('login.ssoRetry')}</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className='flex min-h-screen flex-col items-center justify-center p-4 text-center'>
      <div className='bg-z-card border-z-line flex w-full max-w-sm flex-col items-center rounded-2xl border p-8 shadow-lg'>
        <Icons.spinner className='text-primary size-8 animate-spin' />
        <h2 className='mt-4 text-base font-semibold'>{t('login.ssoAuthenticating')}</h2>
        <p className='text-z-muted mt-1 text-xs'>{t('login.ssoRedirecting')}</p>
      </div>
    </div>
  );
}

export default function SSOCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className='flex min-h-screen items-center justify-center'>
          <Icons.spinner className='text-primary size-8 animate-spin' />
        </div>
      }
    >
      <SSOCallbackHandler />
    </Suspense>
  );
}
