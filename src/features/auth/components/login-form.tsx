'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Icons } from '@/components/icons';
import Link from 'next/link';
import { ROUTES } from '@/config/routes';
import { useAppForm } from '@/components/ui/tanstack-form';
import { useAppAuth } from '@/lib/auth';
import { TOTP_CODE_LENGTH } from '@/lib/auth/constants';
import { useAuthRedirect } from '../hooks';
import { loginSchema } from '../schema';
import { startSSOLogin } from '../services/sso.service';
import { toast } from 'sonner';

export function LoginForm() {
  const t = useTranslations('auth.login');
  const { login, isAuthenticated } = useAppAuth();
  const { redirectToTarget } = useAuthRedirect();
  const [loading, setLoading] = useState(false);
  const [isSSOLoading, setIsSSOLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      redirectToTarget();
    }
  }, [isAuthenticated, redirectToTarget]);

  const form = useAppForm({
    defaultValues: {
      email: '',
      password: '',
      totpCode: ''
    },
    onSubmit: async ({ value }) => {
      if (loading) return;
      setLoading(true);
      try {
        await login({ email: value.email, password: value.password, totpCode: value.totpCode });
      } finally {
        setLoading(false);
      }
    }
  });

  return (
    <div className='grid gap-6 w-full max-w-sm'>
      <div className='flex flex-col space-y-2 text-center'>
        <h1 className='text-2xl font-bold tracking-tight'>{t('title')}</h1>
        <p className='text-sm text-muted-foreground'>{t('subtitle')}</p>
      </div>

      {/* Primary Broker SSO Login for End-Users (F0, F1, F2) */}
      <Button
        type='button'
        variant='default'
        size='lg'
        className='w-full font-semibold shadow-sm'
        disabled={loading || isSSOLoading}
        onClick={async () => {
          setIsSSOLoading(true);
          try {
            await startSSOLogin();
          } catch (err) {
            setIsSSOLoading(false);
            const msg = err instanceof Error ? err.message : t('ssoFailed');
            toast.error(msg);
          }
        }}
      >
        {isSSOLoading ? (
          <Icons.spinner className='mr-2 size-4 animate-spin' />
        ) : (
          <Icons.zShieldCheck className='mr-2 size-4' />
        )}
        {isSSOLoading ? t('ssoRedirecting') : t('ssoSubmit')}
      </Button>

      <div className='relative my-1'>
        <div className='absolute inset-0 flex items-center'>
          <span className='w-full border-t border-border' />
        </div>
        <div className='relative flex justify-center text-xs uppercase'>
          <span className='bg-background text-muted-foreground px-2'>{t('orAdminLogin')}</span>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          form.handleSubmit();
        }}
        method='post'
        action='#'
        className='space-y-4'
      >
        <form.AppField
          name='email'
          validators={{
            onChange: ({ value }) => {
              const res = loginSchema.shape.email.safeParse(value);
              return res.success ? undefined : res.error.issues[0]?.message;
            }
          }}
        >
          {(field) => (
            <div className='space-y-2'>
              <Label htmlFor='email'>{t('emailLabel')}</Label>
              <Input
                id='email'
                type='email'
                placeholder={t('emailPlaceholder')}
                required
                disabled={loading}
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
              />
              {field.state.meta.errors?.[0] && (
                <p className='text-xs text-destructive mt-1.5'>{field.state.meta.errors[0]}</p>
              )}
            </div>
          )}
        </form.AppField>

        <form.AppField
          name='password'
          validators={{
            onChange: ({ value }) => {
              const res = loginSchema.shape.password.safeParse(value);
              return res.success ? undefined : res.error.issues[0]?.message;
            }
          }}
        >
          {(field) => (
            <div className='space-y-2'>
              <Label htmlFor='password'>{t('passwordLabel')}</Label>
              <Input
                id='password'
                type='password'
                required
                disabled={loading}
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
              />
              {field.state.meta.errors?.[0] && (
                <p className='text-xs text-destructive mt-1.5'>{field.state.meta.errors[0]}</p>
              )}
            </div>
          )}
        </form.AppField>

        <form.AppField
          name='totpCode'
          validators={{
            onChange: ({ value }) =>
              loginSchema.shape.totpCode.safeParse(value).success ? undefined : t('totpInvalid')
          }}
        >
          {(field) => (
            <div className='space-y-2'>
              <Label htmlFor='totpCode'>{t('totpLabel')}</Label>
              <Input
                id='totpCode'
                type='text'
                inputMode='numeric'
                autoComplete='one-time-code'
                pattern={`\\d{${TOTP_CODE_LENGTH}}`}
                maxLength={TOTP_CODE_LENGTH}
                placeholder={t('totpPlaceholder')}
                required
                disabled={loading}
                value={field.state.value}
                onChange={(e) =>
                  field.handleChange(e.target.value.replace(/\D/g, '').slice(0, TOTP_CODE_LENGTH))
                }
                onBlur={field.handleBlur}
              />
              {field.state.meta.errors?.[0] && (
                <p className='text-xs text-destructive mt-1.5'>{field.state.meta.errors[0]}</p>
              )}
            </div>
          )}
        </form.AppField>

        <form.Subscribe selector={(state) => [state.isSubmitting] as const}>
          {([isSubmitting]) => (
            <Button type='submit' className='w-full' disabled={loading || isSubmitting}>
              {(loading || isSubmitting) && <Icons.spinner className='mr-2 h-4 w-4 animate-spin' />}
              {loading || isSubmitting ? t('submitting') : t('submit')}
            </Button>
          )}
        </form.Subscribe>
      </form>

      <div className='text-center text-sm text-muted-foreground'>
        {t('noAccount')}{' '}
        <Link
          href={ROUTES.AUTH.SIGN_UP}
          className='underline underline-offset-4 hover:text-primary font-medium'
        >
          {t('registerNow')}
        </Link>
      </div>
    </div>
  );
}
