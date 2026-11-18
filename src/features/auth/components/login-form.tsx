'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useAppAuth } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Icons } from '@/components/icons';
import Link from 'next/link';
import { ROUTES } from '@/config/routes';

export function LoginForm() {
  const t = useTranslations('auth.login');
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, isAuthenticated } = useAppAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const rawRedirect = searchParams?.get('redirect_url');
  const redirectTarget =
    rawRedirect && rawRedirect.startsWith('/') && !rawRedirect.startsWith('//')
      ? rawRedirect
      : ROUTES.DASHBOARD.OVERVIEW;

  useEffect(() => {
    if (isAuthenticated) {
      router.push(redirectTarget);
    }
  }, [isAuthenticated, router, redirectTarget]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!email || !password || loading) return;
    setLoading(true);
    try {
      await login({ email, password });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='grid gap-6 w-full max-w-sm'>
      <div className='flex flex-col space-y-2 text-center'>
        <h1 className='text-2xl font-bold tracking-tight'>{t('title')}</h1>
        <p className='text-sm text-muted-foreground'>{t('subtitle')}</p>
      </div>

      <form onSubmit={handleSubmit} method='post' action='#' className='space-y-4'>
        <div className='space-y-2'>
          <Label htmlFor='email'>{t('emailLabel')}</Label>
          <Input
            id='email'
            type='email'
            placeholder={t('emailPlaceholder')}
            required
            disabled={loading}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className='space-y-2'>
          <Label htmlFor='password'>{t('passwordLabel')}</Label>
          <Input
            id='password'
            type='password'
            required
            disabled={loading}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <Button type='submit' className='w-full' disabled={loading}>
          {loading && <Icons.spinner className='mr-2 h-4 w-4 animate-spin' />}
          {loading ? t('submitting') : t('submit')}
        </Button>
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

export default LoginForm;
