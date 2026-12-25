import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { ZIconTile } from '@/components/zentrix/primitives';
import { supportTicketHref } from '@/config/routes';
import { formatTradeDateTime } from '@/features/trades/format';
import type { SupportTicket } from '../types';
import { TicketStatusPill } from './ticket-status-pill';

export function TicketList({ tickets }: { tickets: SupportTicket[] }) {
  const t = useTranslations('support');

  if (tickets.length === 0) {
    return (
      <div className='text-z-muted flex flex-col items-center gap-2 px-6 pt-8 pb-14 text-center text-[13px]'>
        <ZIconTile tone='neu'>
          <Icons.chat size={18} />
        </ZIconTile>
        <span className='text-z-fg font-semibold'>{t('empty.title')}</span>
        <span className='max-w-[360px] text-[12px]'>{t('empty.body')}</span>
      </div>
    );
  }

  return (
    <ul className='m-0 list-none p-0'>
      {tickets.map((ticket) => (
        <li key={ticket.id} className='border-z-line-soft border-t'>
          <Link
            href={supportTicketHref(ticket.id)}
            className='hover:bg-z-hover text-z-fg hover:text-z-fg flex items-center gap-4 px-6 py-4 max-[700px]:px-4'
          >
            <span className='min-w-0 flex-1'>
              <span className='block truncate text-[14px] font-semibold'>{ticket.subject}</span>
              <span className='text-z-muted mt-0.5 block text-[12px]'>
                {t(`category.${ticket.category}`)} ·{' '}
                <span className='num'>{formatTradeDateTime(ticket.updatedAt)}</span>
              </span>
            </span>
            <TicketStatusPill status={ticket.status} />
            <Icons.zChevronRight size={14} className='text-z-muted shrink-0' />
          </Link>
        </li>
      ))}
    </ul>
  );
}
