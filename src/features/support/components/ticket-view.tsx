'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import PageContainer from '@/components/layout/page-container';
import { ZBreadcrumb } from '@/components/zentrix/breadcrumb';
import { ConfirmDialog } from '@/components/zentrix/confirm-dialog';
import { ZLoadError } from '@/components/zentrix/load-error';
import { ZButton, ZCard, ZCardBody, zText } from '@/components/zentrix/primitives';
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/config/routes';
import { cn } from '@/lib/utils';
import { supportErrorKey } from '../errors';
import { useCloseTicket, useSupportTicket } from '../queries';
import { SupportStatus } from '../types';
import { ReplyForm } from './reply-form';
import { TicketMessages } from './ticket-messages';
import { TicketStatusPill } from './ticket-status-pill';

export function TicketView({ ticketId }: { ticketId: string }) {
  const t = useTranslations('support');
  const tRoot = useTranslations();
  const { data: ticket, isError, error, refetch } = useSupportTicket(ticketId);
  const closeTicket = useCloseTicket(ticketId);
  const [confirming, setConfirming] = React.useState(false);

  async function handleClose(): Promise<void> {
    try {
      await closeTicket.mutateAsync();
      toast.success(t('closed'));
    } catch (err) {
      toast.error(t('closeFailed'), { description: tRoot(supportErrorKey(err)) });
    }
    setConfirming(false);
  }

  const isClosed = ticket?.status === SupportStatus.CLOSED;

  function renderConversation() {
    if (ticket) {
      return (
        <>
          <TicketMessages messages={ticket.messages} />
          {isClosed ? (
            <p className='border-z-line-soft text-z-muted m-0 border-t pt-5 text-[13px]'>
              {t('closedNote')}
            </p>
          ) : (
            <ReplyForm ticketId={ticketId} />
          )}
        </>
      );
    }
    if (isError) {
      return <ZLoadError error={error} onRetry={() => void refetch()} />;
    }
    return (
      <div aria-busy='true' className='flex flex-col gap-4'>
        <Skeleton className='h-20 w-3/4 rounded-2xl' />
        <Skeleton className='ml-auto h-20 w-3/4 rounded-2xl' />
      </div>
    );
  }

  return (
    <PageContainer
      pageBreadcrumb={
        <ZBreadcrumb
          ariaLabel={tRoot('portal.breadcrumbAria')}
          items={[
            { label: t('title'), href: ROUTES.DASHBOARD.SUPPORT },
            { label: t('conversation') }
          ]}
        />
      }
      pageTitle={
        <span className='flex flex-wrap items-center gap-3 break-words'>
          {ticket?.subject ?? t('conversation')}
          {ticket && (
            <span className='tracking-normal'>
              <TicketStatusPill status={ticket.status} />
            </span>
          )}
        </span>
      }
      pageDescription={
        ticket && (
          <>
            {t(`category.${ticket.category}`)}
            {ticket.reference && (
              <>
                {' · '}
                <span className={cn(zText.mono, 'break-all')}>{ticket.reference}</span>
              </>
            )}
          </>
        )
      }
      pageHeaderAction={
        ticket &&
        !isClosed && <ZButton onClick={() => setConfirming(true)}>{t('closeTicket')}</ZButton>
      }
    >
      <ZCard aria-label={t('conversation')} className='max-w-[860px]'>
        <ZCardBody className='gap-5 pt-6 max-[700px]:px-4'>{renderConversation()}</ZCardBody>
      </ZCard>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t('closeConfirm.title')}
        description={t('closeConfirm.body')}
        confirmLabel={t('closeTicket')}
        pending={closeTicket.isPending}
        onConfirm={() => void handleClose()}
      />
    </PageContainer>
  );
}
