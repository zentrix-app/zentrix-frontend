'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { useAppAuth } from '@/lib/auth';
import { useAuthRedirect, useExchangeName } from '../hooks';
import { SsoAction } from './sso-action';

export function LoginForm() {
  const t = useTranslations('auth.login');
  const exchangeName = useExchangeName();
  const { isAuthenticated } = useAppAuth();
  const { redirectTarget, redirectToTarget } = useAuthRedirect();

  useEffect(() => {
    if (isAuthenticated) {
      redirectToTarget();
    }
  }, [isAuthenticated, redirectToTarget]);

  return (
    <>
      {/* The button already says it on screen; screen readers still need a page heading */}
      <h1 className='sr-only'>{t('title')}</h1>
      <SsoAction
        label={exchangeName ? t('ssoSubmit', { brand: exchangeName }) : t('ssoDefaultSubmit')}
        returnTo={redirectTarget}
      />
    </>
  );
}
