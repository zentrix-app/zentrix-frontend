'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import Link from 'next/link';
import { ROUTES } from '@/config/routes';
import { useAppAuth } from '@/lib/auth';
import { useTenant } from '@/hooks/use-current-tenant';
import { useAuthRedirect, useReferralCapture } from '../hooks';
import { ssoReasonOf } from '../sso-error';
import { startSSOLogin } from '../services/sso.service';
import { toast } from 'sonner';

export function RegisterForm() {
  const t = useTranslations('auth.register');
  const tError = useTranslations('auth.ssoErrors');
  const tenant = useTenant();
  const { isAuthenticated } = useAppAuth();
  const { redirectToTarget } = useAuthRedirect();
  const referralCode = useReferralCapture();
  const [isSSOLoading, setIsSSOLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      redirectToTarget();
    }
  }, [isAuthenticated, redirectToTarget]);

  const handleSSO = async () => {
    if (isSSOLoading) return;
    setIsSSOLoading(true);
    try {
      await startSSOLogin(undefined, referralCode ?? undefined);
    } catch (err) {
      setIsSSOLoading(false);
      toast.error(tError(ssoReasonOf(err)));
    }
  };

  const brandName = tenant?.brand?.name || 'Broker';

  const benefits = [
    {
      icon: Icons.zTrades,
      title: t('benefit1Title'),
      desc: t('benefit1Desc')
    },
    {
      icon: Icons.zNetwork,
      title: t('benefit2Title'),
      desc: t('benefit2Desc')
    },
    {
      icon: Icons.zWallet,
      title: t('benefit3Title'),
      desc: t('benefit3Desc')
    }
  ];

  return (
    <div className='grid gap-6 w-full max-w-sm'>
      <div className='flex flex-col space-y-2 text-center'>
        <h1 className='text-2xl font-bold tracking-tight'>{t('title')}</h1>
        <p className='text-sm text-muted-foreground'>{t('subtitle')}</p>
      </div>

      {referralCode && (
        <div
          data-slot='referral-badge'
          className='flex items-center gap-2 rounded-lg border border-z-primary/30 bg-z-primary/10 px-3.5 py-2.5 text-xs font-medium text-z-primary-text'
        >
          <Icons.sparkles className='size-4 shrink-0 text-z-primary' />
          <span>{t('referredBy', { code: referralCode })}</span>
        </div>
      )}

      <div className='space-y-3 rounded-lg border border-border bg-card/50 p-4'>
        {benefits.map((item, idx) => {
          const Icon = item.icon;
          return (
            <div key={idx} className='flex items-start gap-3'>
              <div className='rounded-md bg-z-surface2 p-1.5 text-z-primary shrink-0 mt-0.5 border border-z-line2'>
                <Icon className='size-4' />
              </div>
              <div className='space-y-0.5'>
                <p className='text-xs font-semibold text-foreground'>{item.title}</p>
                <p className='text-[11px] text-muted-foreground leading-normal'>{item.desc}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className='space-y-2'>
        <Button
          type='button'
          variant='default'
          size='lg'
          className='w-full font-semibold shadow-sm text-sm'
          disabled={isSSOLoading}
          onClick={handleSSO}
        >
          {isSSOLoading ? (
            <Icons.spinner className='mr-2 size-4 animate-spin' />
          ) : (
            <Icons.zShieldCheck className='mr-2 size-4' />
          )}
          {isSSOLoading
            ? t('ssoRedirecting', { brand: brandName })
            : t('ssoSubmit', { brand: brandName })}
        </Button>
      </div>

      <div className='text-center text-sm text-muted-foreground pt-2 border-t border-border'>
        {t('hasAccount')}{' '}
        <Link
          href={ROUTES.AUTH.SIGN_IN}
          className='underline underline-offset-4 hover:text-primary font-medium text-foreground'
        >
          {t('loginNow')}
        </Link>
      </div>
    </div>
  );
}
