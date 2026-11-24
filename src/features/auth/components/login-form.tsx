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
import { startSSOLogin } from '../services/sso.service';
import { toast } from 'sonner';

export function LoginForm() {
  const t = useTranslations('auth.login');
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
      const msg = err instanceof Error ? err.message : t('ssoFailed');
      toast.error(msg);
    }
  };

  const brandName = tenant?.brand?.name || 'Broker';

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
          <Icons.zNetwork className='size-4 shrink-0 text-z-primary' />
          <span>{t('referredBy', { code: referralCode })}</span>
        </div>
      )}

      {/* 100% Broker SSO for End-Users (F0, F1, F2) */}
      <div className='space-y-3'>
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

        <p className='text-xs text-center text-muted-foreground leading-relaxed px-1'>
          {t('ssoHint')}
        </p>
      </div>

      <div className='text-center text-sm text-muted-foreground pt-2 border-t border-border'>
        {t('newTraderPrompt')}{' '}
        <Link
          href={ROUTES.AUTH.SIGN_UP}
          className='underline underline-offset-4 hover:text-primary font-medium text-foreground'
        >
          {t('exploreBenefits')}
        </Link>
      </div>
    </div>
  );
}
