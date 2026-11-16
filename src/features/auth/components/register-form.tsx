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

export function RegisterForm() {
  const t = useTranslations('auth.register');
  const { register } = useAppAuth();
  const searchParams = useSearchParams();

  const initialRef = searchParams?.get('ref') || searchParams?.get('referral') || '';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [referralCode, setReferralCode] = useState(initialRef ? initialRef.toUpperCase() : '');
  const [loading, setLoading] = useState(false);
  const [hasRefFromUrl, setHasRefFromUrl] = useState(Boolean(initialRef));

  useEffect(() => {
    const ref = searchParams?.get('ref') || searchParams?.get('referral');
    if (ref) {
      setReferralCode(ref.toUpperCase());
      setHasRefFromUrl(true);
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password) return;
    setLoading(true);
    try {
      await register({
        name,
        email,
        password,
        referralCode: referralCode.trim() || undefined
      });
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

      <form onSubmit={handleSubmit} className='space-y-4'>
        <div className='space-y-2'>
          <Label htmlFor='name'>{t('nameLabel')}</Label>
          <Input
            id='name'
            type='text'
            placeholder={t('namePlaceholder')}
            required
            disabled={loading}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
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
            placeholder={t('passwordPlaceholder')}
            required
            minLength={8}
            disabled={loading}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div className='space-y-2'>
          <div className='flex items-center justify-between'>
            <Label htmlFor='referralCode'>{t('referralLabel')}</Label>
            {hasRefFromUrl && (
              <span className='text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded font-bold'>
                {t('autoFilledRef')}
              </span>
            )}
          </div>
          <Input
            id='referralCode'
            type='text'
            placeholder={t('referralPlaceholder')}
            maxLength={8}
            disabled={loading}
            value={referralCode}
            onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
          />
        </div>
        <Button type='submit' className='w-full' disabled={loading}>
          {loading && <Icons.spinner className='mr-2 h-4 w-4 animate-spin' />}
          {loading ? t('submitting') : t('submit')}
        </Button>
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

export default RegisterForm;
