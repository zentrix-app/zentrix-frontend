'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/layout/logo';

export default function OfflinePage() {
  const t = useTranslations('offline');
  const [isRetrying, setIsRetrying] = useState(false);

  useEffect(() => {
    function handleOnline() {
      window.location.reload();
    }

    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  const handleRetry = () => {
    setIsRetrying(true);
    window.location.reload();
  };

  return (
    <div className='flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12 text-foreground'>
      <div className='w-full max-w-md space-y-6 text-center'>
        <div className='flex justify-center'>
          <Logo />
        </div>

        <div className='mx-auto flex size-20 items-center justify-center rounded-full bg-muted/60 text-muted-foreground ring-1 ring-border'>
          <Icons.wifiOff className='size-10 text-primary' />
        </div>

        <div className='space-y-2'>
          <h1 className='text-2xl font-bold tracking-tight'>{t('title')}</h1>
          <p className='text-muted-foreground text-sm leading-relaxed'>{t('description')}</p>
        </div>

        <div className='pt-2'>
          <Button
            onClick={handleRetry}
            disabled={isRetrying}
            className='w-full sm:w-auto min-w-36 gap-2'
          >
            {isRetrying ? (
              <Icons.spinner className='size-4 animate-spin' />
            ) : (
              <Icons.refresh className='size-4' />
            )}
            {t('retry')}
          </Button>
        </div>
      </div>
    </div>
  );
}
