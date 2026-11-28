'use client';

import { useTranslations } from 'next-intl';
import PageContainer from '@/components/layout/page-container';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';

interface HomeErrorStateProps {
  onRetry: () => void;
}

export function HomeErrorState({ onRetry }: HomeErrorStateProps) {
  const t = useTranslations('home.loadError');
  const tc = useTranslations('common');

  return (
    <PageContainer pageTitle={t('title')}>
      <div className='flex flex-col gap-4'>
        <Alert variant='destructive'>
          <Icons.alertCircle className='h-4 w-4' />
          <AlertTitle>{tc('error')}</AlertTitle>
          <AlertDescription className='mt-1 text-sm'>{t('description')}</AlertDescription>
        </Alert>
        <div>
          <Button onClick={onRetry} variant='default' size='sm'>
            <Icons.refresh className='mr-1.5 h-4 w-4' />
            {tc('retry')}
          </Button>
        </div>
      </div>
    </PageContainer>
  );
}
