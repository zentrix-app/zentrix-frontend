'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { AuthHeading } from '@/features/auth/components/auth-heading';
import { SsoAction } from '@/features/auth/components/sso-action';
import { useExchangeName } from '@/features/auth/hooks';
import { reasonFromOAuthError, SsoErrorReason, ssoReasonOf } from '@/features/auth/sso-error';
import { verifySSOCallback } from '@/features/auth/sso-flow';
import { Icons } from '@/components/icons';
import { useAppUser } from '@/lib/auth';
import { saveFlashToast } from '@/lib/flash-toast';

const SPINNER = <Icons.spinner className='text-primary mx-auto size-6 animate-spin' />;

function SSOCallbackHandler() {
  const searchParams = useSearchParams();
  const t = useTranslations('auth');
  const exchangeName = useExchangeName();
  const { isLoaded } = useAppUser();
  const [errorReason, setErrorReason] = useState<SsoErrorReason | null>(null);
  const isProcessingRef = React.useRef(false);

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
        // The full page load would remove a toast shown here
        saveFlashToast({ title: t('notifications.loginSuccess') });
        // Full page load for the new cookies; replaced, because the used code would fail on "back"
        window.location.replace(returnTo);
      } catch (err) {
        setErrorReason(ssoReasonOf(err));
      }
    }

    void handleExchange();
  }, [searchParams, t, isLoaded]);

  if (errorReason) {
    return (
      <div className='flex flex-col gap-8'>
        <AuthHeading title={t('login.ssoFailed')} />
        <SsoAction label={t('login.ssoRetry')} initialError={errorReason} />
      </div>
    );
  }

  return (
    <div role='status' className='flex flex-col gap-8'>
      <AuthHeading
        title={t('login.ssoAuthenticating')}
        description={
          exchangeName
            ? t('login.ssoReturned', { brand: exchangeName })
            : t('login.ssoDefaultReturned')
        }
      />
      {SPINNER}
    </div>
  );
}

export default function SSOCallbackPage() {
  return (
    <Suspense fallback={SPINNER}>
      <SSOCallbackHandler />
    </Suspense>
  );
}
