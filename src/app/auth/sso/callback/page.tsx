'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { ROUTES } from '@/config/routes';
import { reasonFromOAuthError, SsoErrorReason, ssoReasonOf } from '@/features/auth/sso-error';
import { verifySSOCallback } from '@/features/auth/sso-flow';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { useTenant } from '@/hooks/use-current-tenant';
import { useAppUser } from '@/lib/auth';
import Link from 'next/link';

function SSOCallbackHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const t = useTranslations('auth');
  const tenant = useTenant();
  const { isLoaded } = useAppUser();
  const [errorReason, setErrorReason] = useState<SsoErrorReason | null>(null);
  const isProcessingRef = React.useRef(false);

  const brandName = tenant?.brand?.name || 'Zentrix';
  const redirectLabel = t('login.ssoRedirecting', { brand: brandName });

  useEffect(() => {
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const error = searchParams.get('error');

    if (error) {
      // The query is attacker-controlled, so its text is never shown
      setErrorReason(reasonFromOAuthError(error));
      return;
    }

    if (!code || !state) {
      setErrorReason(SsoErrorReason.EXPIRED);
      return;
    }

    // The session check of the previous account may still set cookies, which must not replace the new ones
    if (!isLoaded || isProcessingRef.current) {
      return;
    }
    isProcessingRef.current = true;

    async function handleExchange() {
      try {
        const returnTo = await verifySSOCallback(
          code as string,
          state as string,
          searchParams.get('iss')
        );
        toast.success(t('notifications.loginSuccess'));
        // Full page load for the new cookies; replaced, because the used code would fail on "back"
        window.location.replace(returnTo);
      } catch (err) {
        const reason = ssoReasonOf(err);
        setErrorReason(reason);
        toast.error(t(`ssoErrors.${reason}`));
      }
    }

    void handleExchange();
  }, [searchParams, router, t, isLoaded]);

  if (errorReason) {
    return (
      <div className='flex min-h-screen flex-col items-center justify-center p-4 text-center'>
        <div className='bg-z-surface border-z-line w-full max-w-md rounded-2xl border p-6 shadow-lg'>
          <div className='mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive'>
            <Icons.warning size={24} />
          </div>
          <h2 className='text-lg font-bold'>{t('login.ssoFailed')}</h2>
          <p className='text-z-muted mt-2 text-sm'>{t(`ssoErrors.${errorReason}`)}</p>
          <Button asChild className='mt-6 w-full' variant='default'>
            <Link href={ROUTES.AUTH.SIGN_IN}>{t('login.ssoRetry')}</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className='flex min-h-screen flex-col items-center justify-center p-4 text-center'>
      <div className='bg-z-surface border-z-line flex w-full max-w-sm flex-col items-center rounded-2xl border p-8 shadow-lg'>
        <Icons.spinner className='text-primary size-8 animate-spin' />
        <h2 className='mt-4 text-base font-semibold'>{t('login.ssoAuthenticating')}</h2>
        <p className='text-z-muted mt-1 text-xs'>{redirectLabel}</p>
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
