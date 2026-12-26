'use client';

import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { ZLoadError } from '@/components/zentrix/load-error';
import { ZCard, ZCardBody, ZCardHeader, ZGrid, ZIconTile } from '@/components/zentrix/primitives';
import { Skeleton } from '@/components/ui/skeleton';
import { useKycState } from '../queries';
import { KycStatus } from '../types';
import { KycForm } from './kyc-form';
import { KycStatusNote } from './kyc-status-note';

const FORM_STATUSES: ReadonlySet<KycStatus> = new Set([KycStatus.NONE, KycStatus.REJECTED]);
const TIP_KEYS = ['clear', 'match', 'private'] as const;

export function KycView() {
  const t = useTranslations('kyc');
  const { data: state, isError, error, refetch } = useKycState();

  function renderMain() {
    if (state) {
      return (
        <>
          <KycStatusNote state={state} />
          {FORM_STATUSES.has(state.status) && <KycForm />}
        </>
      );
    }
    if (isError) {
      return (
        <ZLoadError error={error} onRetry={() => void refetch()}>
          <ZIconTile tone='down'>
            <Icons.alertCircle size={18} />
          </ZIconTile>
        </ZLoadError>
      );
    }
    return (
      <div aria-busy='true' className='flex flex-col gap-5'>
        <Skeleton className='h-16 w-full rounded-xl' />
        <Skeleton className='h-11 w-full rounded-xl' />
        <Skeleton className='h-11 w-full rounded-xl' />
        <Skeleton className='h-32 w-full rounded-xl' />
      </div>
    );
  }

  return (
    <PageContainer
      pageTitle={t('title')}
      pageDescription={state?.required === false ? undefined : t('description')}
    >
      <ZGrid>
        <ZCard span={8} className='self-start' aria-label={t('title')}>
          <ZCardBody className='gap-6 pt-6'>{renderMain()}</ZCardBody>
        </ZCard>
        <ZCard span={4} className='self-start' aria-label={t('tips.title')}>
          <ZCardHeader title={t('tips.title')} />
          <ZCardBody>
            <ul className='m-0 flex list-none flex-col gap-3 p-0'>
              {TIP_KEYS.map((key) => (
                <li key={key} className='text-z-text2 flex items-start gap-2.5 text-[13px]'>
                  <Icons.zCheck size={15} className='text-z-up mt-0.5 shrink-0' />
                  {t(`tips.${key}`)}
                </li>
              ))}
            </ul>
          </ZCardBody>
        </ZCard>
      </ZGrid>
    </PageContainer>
  );
}
