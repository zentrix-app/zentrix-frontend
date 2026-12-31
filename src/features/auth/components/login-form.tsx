'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { useAppAuth } from '@/lib/auth';
import { useAuthRedirect, useExchangeName } from '../hooks';
import { AuthHeading } from './auth-heading';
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
    <div className='flex flex-col gap-8'>
      <AuthHeading title={t('title')} description={t('subtitle')} />
      <SsoAction
        label={exchangeName ? t('ssoSubmit', { brand: exchangeName }) : t('ssoDefaultSubmit')}
        returnTo={redirectTarget}
      />
    </div>
  );
}
