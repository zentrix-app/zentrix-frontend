'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';
import { useAppAuth } from '@/lib/auth';
import { loadErrorReason, LoadErrorReason } from '@/lib/services/load-error';

export interface DashboardErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

interface DashboardErrorViewProps extends DashboardErrorProps {
  title: string;
  description: string;
}

export function DashboardErrorView({ error, reset, title, description }: DashboardErrorViewProps) {
  const t = useTranslations('common');
  const { signOut } = useAppAuth();
  const reason = loadErrorReason(error);

  return (
    <div className='flex w-full max-w-[1360px] flex-col gap-6 px-8 pt-7 pb-14 max-[700px]:px-4 max-[700px]:pt-5 max-[700px]:pb-10'>
      <div className='flex flex-wrap items-end justify-between gap-4'>
        <div>
          <h1 className='text-[28px] leading-[1.2] font-bold tracking-[-0.02em]'>{title}</h1>
          <p className='text-z-muted mt-1.5 text-[12px]'>{description}</p>
        </div>
      </div>

      <div className='flex flex-col gap-4'>
        <Alert variant='destructive'>
          <Icons.alertCircle className='h-4 w-4' />
          <AlertTitle>{t('error')}</AlertTitle>
          <AlertDescription className='mt-1 text-sm'>{t(`loadErrors.${reason}`)}</AlertDescription>
        </Alert>

        <div className='flex flex-wrap items-center gap-3'>
          {reason === LoadErrorReason.SESSION_ENDED ? (
            <Button onClick={() => void signOut()} variant='default' size='sm'>
              {t('session.ended.action')}
            </Button>
          ) : (
            <Button onClick={() => reset()} variant='default' size='sm'>
              <Icons.refresh className='mr-1.5 h-4 w-4' />
              {t('retry')}
            </Button>
          )}
          <Button asChild variant='outline' size='sm'>
            <Link href={ROUTES.DASHBOARD.ROOT}>{t('backToHome')}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
