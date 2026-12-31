'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { ROUTES } from '@/config/routes';
import { AuthHeading } from '@/features/auth/components/auth-heading';
import { useExchangeName } from '@/features/auth/hooks';
import { reasonFromOAuthError, SsoErrorReason, ssoReasonOf } from '@/features/auth/sso-error';
import { verifySSOCallback } from '@/features/auth/sso-flow';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { ZIconTile } from '@/components/zentrix/primitives';
import { useAppUser } from '@/lib/auth';
import { saveFlashToast } from '@/lib/flash-toast';
import Link from 'next/link';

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
      <div role='alert' className='flex flex-col gap-6'>
        <ZIconTile tone='down'>
          <Icons.warning size={18} />
        </ZIconTile>
        <AuthHeading title={t('login.ssoFailed')} description={t(`ssoErrors.${errorReason}`)} />
        <Button asChild size='lg' className='h-12 w-full text-[15px] font-semibold'>
          <Link href={ROUTES.AUTH.SIGN_IN}>{t('login.ssoRetry')}</Link>
        </Button>
      </div>
    );
  }

  return (
    <div role='status' className='flex flex-col gap-6'>
      <CallbackSpinner />
      <AuthHeading
        title={t('login.ssoAuthenticating')}
        description={
          exchangeName
            ? t('login.ssoReturned', { brand: exchangeName })
            : t('login.ssoDefaultReturned')
        }
      />
    </div>
  );
}

function CallbackSpinner() {
  return (
    <ZIconTile tone='pri'>
      <Icons.spinner size={18} className='animate-spin' />
    </ZIconTile>
  );
}

export default function SSOCallbackPage() {
  return (
    <Suspense fallback={<CallbackSpinner />}>
      <SSOCallbackHandler />
    </Suspense>
  );
}
