'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { ZLoadError } from '@/components/zentrix/load-error';
import { ZButton, ZCard, ZCardHeader } from '@/components/zentrix/primitives';
import { ZPagination } from '@/components/zentrix/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { useSupportTickets } from '../queries';
import type { NewSupportTicket } from '../types';
import { NewTicketDialog } from './new-ticket-dialog';
import { TicketList } from './ticket-list';

const SKELETON_ROWS = [0, 1, 2];

interface SupportViewProps {
  // Set when a withdrawal or trade opened the page: the form starts open with it
  prefill: Pick<NewSupportTicket, 'category' | 'reference'> | null;
}

export function SupportView({ prefill }: SupportViewProps) {
  const t = useTranslations('support');
  const [page, setPage] = React.useState(1);
  const [creating, setCreating] = React.useState(prefill !== null);
  const { data, isError, error, refetch } = useSupportTickets(page);

  function renderTickets() {
    if (data) {
      return (
        <>
          <TicketList tickets={data.data} />
          <ZPagination
            pagination={data.pagination}
            onPageChange={setPage}
            className='px-6 max-[700px]:px-4'
          />
        </>
      );
    }
    if (isError) {
      return <ZLoadError error={error} onRetry={() => void refetch()} className='px-6 py-12' />;
    }
    return (
      <div aria-busy='true' className='flex flex-col gap-3 p-6'>
        {SKELETON_ROWS.map((row) => (
          <Skeleton key={row} className='h-14 w-full rounded-xl' />
        ))}
      </div>
    );
  }

  return (
    <PageContainer
      pageTitle={t('title')}
      pageDescription={t('description')}
      pageHeaderAction={
        <ZButton variant='primary' onClick={() => setCreating(true)}>
          <Icons.add size={16} /> {t('new')}
        </ZButton>
      }
    >
      <ZCard aria-label={t('listTitle')}>
        <ZCardHeader title={t('listTitle')} className='pb-4 max-[700px]:px-4' />
        {renderTickets()}
      </ZCard>
      <NewTicketDialog open={creating} onOpenChange={setCreating} prefill={prefill} />
    </PageContainer>
  );
}
