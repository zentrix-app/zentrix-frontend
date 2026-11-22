'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { ROUTES } from '@/config/routes';

export default function DashboardError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('common');

  return (
    <div className='flex w-full max-w-[1360px] flex-col gap-6 px-8 pt-7 pb-14 max-[700px]:px-4 max-[700px]:pt-5 max-[700px]:pb-10'>
      <div className='flex flex-wrap items-end justify-between gap-4'>
        <div>
          <h1 className='text-[28px] leading-[1.2] font-bold tracking-[-0.02em]'>
            {t('dashboard')}
          </h1>
          <p className='text-z-muted mt-1.5 text-[12px]'>{t('dashboardDescription')}</p>
        </div>
      </div>

      <div className='flex flex-col gap-4'>
        <Alert variant='destructive'>
          <Icons.alertCircle className='h-4 w-4' />
          <AlertTitle>{t('error')}</AlertTitle>
          <AlertDescription className='mt-1 text-sm'>
            {error.message || t('copyFailed')}
          </AlertDescription>
        </Alert>

        <div className='flex flex-wrap items-center gap-3'>
          <Button onClick={() => reset()} variant='default' size='sm'>
            <Icons.refresh className='mr-1.5 h-4 w-4' />
            {t('retry')}
          </Button>
          <Button asChild variant='outline' size='sm'>
            <Link href={ROUTES.DASHBOARD.ROOT}>{t('backToHome')}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
