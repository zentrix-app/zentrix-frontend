import { useTranslations } from 'next-intl';

import { formatTradeDateTime } from '@/features/trades/format';
import { cn } from '@/lib/utils';
import { SupportAuthor, type SupportMessage } from '../types';

export function TicketMessages({ messages }: { messages: SupportMessage[] }) {
  const t = useTranslations('support');
  return (
    <ol aria-live='polite' className='m-0 flex list-none flex-col gap-4 p-0'>
      {messages.map((message) => {
        const own = message.from === SupportAuthor.MEMBER;
        return (
          <li
            key={message.id}
            className={cn(
              'flex max-w-[85%] flex-col gap-1',
              own ? 'items-end self-end' : 'self-start'
            )}
          >
            <span className='text-z-muted text-[11px]'>
              <span className='text-z-text2 font-semibold'>
                {own ? t('you') : message.authorName}
              </span>{' '}
              · <span className='num'>{formatTradeDateTime(message.createdAt)}</span>
            </span>
            <p
              className={cn(
                'm-0 rounded-2xl border px-4 py-3 text-[14px] break-words whitespace-pre-wrap',
                own ? 'border-z-primary-line bg-z-primary-softer' : 'border-z-line bg-z-sunken'
              )}
            >
              {message.body}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
