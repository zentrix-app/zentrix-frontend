'use client';

import { useTranslations } from 'next-intl';
import { ROUTES } from '@/config/routes';
import { AUTH_FORM_CLASS } from '../constants';
import { useExchangeName } from '../hooks';
import { AuthHeading } from './auth-heading';
import { AuthSwitchLink } from './auth-switch-link';
import { MoneyFlowStrip } from './money-flow';
import { SsoAction } from './sso-action';

export function LoginForm() {
  const t = useTranslations('auth.login');
  const exchangeName = useExchangeName();

  return (
    <div className={AUTH_FORM_CLASS}>
      <AuthHeading title={t('title')} description={t('subtitle')} />
      <MoneyFlowStrip className='border-z-line bg-z-sunken rounded-2xl border px-2 py-6 max-sm:my-auto lg:hidden' />
      <SsoAction
        label={exchangeName ? t('ssoSubmit', { brand: exchangeName }) : t('ssoDefaultSubmit')}
      />
      <AuthSwitchLink
        prompt={t('newTraderPrompt')}
        label={t('exploreBenefits')}
        href={ROUTES.AUTH.SIGN_UP}
      />
    </div>
  );
}
