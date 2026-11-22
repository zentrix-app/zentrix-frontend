'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { useAppAuth } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Icons } from '@/components/icons';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ROUTES } from '@/config/routes';
import { useAppForm } from '@/components/ui/tanstack-form';
import { registerSchema } from '../schema';

export function RegisterForm() {
  const t = useTranslations('auth.register');
  const { register } = useAppAuth();
  const searchParams = useSearchParams();

  const initialRef = searchParams?.get('ref') || searchParams?.get('referral') || '';
  const [loading, setLoading] = useState(false);
  const [hasRefFromUrl, setHasRefFromUrl] = useState(Boolean(initialRef));

  const form = useAppForm({
    defaultValues: {
      name: '',
      email: '',
      password: '',
      referralCode: initialRef ? initialRef.toUpperCase() : ''
    },
    onSubmit: async ({ value }) => {
      if (!value.name || !value.email || !value.password) return;
      setLoading(true);
      try {
        await register({
          name: value.name,
          email: value.email,
          password: value.password,
          referralCode: value.referralCode.trim() || undefined
        });
      } finally {
        setLoading(false);
      }
    }
  });

  useEffect(() => {
    const ref = searchParams?.get('ref') || searchParams?.get('referral');
    if (ref) {
      form.setFieldValue('referralCode', ref.toUpperCase());
      setHasRefFromUrl(true);
    }
  }, [searchParams, form]);

  return (
    <div className='grid gap-6 w-full max-w-sm'>
      <div className='flex flex-col space-y-2 text-center'>
        <h1 className='text-2xl font-bold tracking-tight'>{t('title')}</h1>
        <p className='text-sm text-muted-foreground'>{t('subtitle')}</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          form.handleSubmit();
        }}
        className='space-y-4'
      >
        <form.AppField
          name='name'
          validators={{
            onChange: ({ value }) => {
              const res = registerSchema.shape.name.safeParse(value);
              return res.success ? undefined : res.error.issues[0]?.message;
            }
          }}
        >
          {(field) => (
            <div className='space-y-2'>
              <Label htmlFor='name'>{t('nameLabel')}</Label>
              <Input
                id='name'
                type='text'
                placeholder={t('namePlaceholder')}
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
          name='email'
          validators={{
            onChange: ({ value }) => {
              const res = registerSchema.shape.email.safeParse(value);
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
              const res = registerSchema.shape.password.safeParse(value);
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
                placeholder={t('passwordPlaceholder')}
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

        <form.AppField name='referralCode'>
          {(field) => (
            <div className='space-y-2'>
              <div className='flex items-center justify-between'>
                <Label htmlFor='referralCode'>{t('referralLabel')}</Label>
                {hasRefFromUrl && (
                  <span className='text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded font-mono font-medium'>
                    {t('autoFilledRef')}
                  </span>
                )}
              </div>
              <Input
                id='referralCode'
                type='text'
                placeholder={t('referralPlaceholder')}
                disabled={loading || hasRefFromUrl}
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value.toUpperCase())}
                onBlur={field.handleBlur}
                className='font-mono uppercase'
              />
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
        {t('hasAccount')}{' '}
        <Link
          href={ROUTES.AUTH.SIGN_IN}
          className='underline underline-offset-4 hover:text-primary font-medium'
        >
          {t('loginNow')}
        </Link>
      </div>
    </div>
  );
}
