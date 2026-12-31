'use client';

import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZIconTile } from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { AUTH_FORM_CLASS } from '../constants';
import { useExchangeName } from '../hooks';
import { AuthHeading } from './auth-heading';
import { AuthSwitchLink } from './auth-switch-link';
import { SsoAction } from './sso-action';

const BENEFITS = [
  { id: 'benefit1', icon: Icons.zTrades },
  { id: 'benefit2', icon: Icons.zNetwork },
  { id: 'benefit3', icon: Icons.zWallet }
] as const;

export function RegisterForm() {
  const t = useTranslations('auth.register');
  const exchangeName = useExchangeName();

  return (
    <div className={AUTH_FORM_CLASS}>
      <AuthHeading title={t('title')} description={t('subtitle')} />
      <ul className='space-y-5 max-sm:my-auto'>
        {BENEFITS.map(({ id, icon: BenefitIcon }) => (
          <li key={id} className='flex items-start gap-3.5'>
            <ZIconTile>
              <BenefitIcon size={18} />
            </ZIconTile>
            <div className='min-w-0'>
              <p className='text-sm font-semibold'>{t(`${id}Title`)}</p>
              <p className='text-muted-foreground mt-0.5 text-[13px] leading-relaxed text-pretty'>
                {t(`${id}Desc`)}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <SsoAction
        label={exchangeName ? t('ssoSubmit', { brand: exchangeName }) : t('ssoDefaultSubmit')}
      />
      <AuthSwitchLink prompt={t('hasAccount')} label={t('loginNow')} href={ROUTES.AUTH.SIGN_IN} />
    </div>
  );
}
