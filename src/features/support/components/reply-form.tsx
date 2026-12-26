'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { Icons } from '@/components/icons';
import { useAppForm } from '@/components/ui/tanstack-form';
import { ZButton, zFieldClass, zText } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import { SUPPORT_MAX_LENGTH } from '../constants';
import { supportErrorKey } from '../errors';
import { useReplyTicket } from '../queries';

export function ReplyForm({ ticketId }: { ticketId: string }) {
  const t = useTranslations('support.reply');
  const tRoot = useTranslations();
  const reply = useReplyTicket(ticketId);
  const inputId = React.useId();

  const form = useAppForm({
    defaultValues: { body: '' },
    onSubmit: async ({ value }) => {
      const body = value.body.trim();
      if (!body) return;
      try {
        await reply.mutateAsync(body);
        form.reset();
      } catch (error) {
        // The text stays in the box so nothing has to be typed again
        toast.error(t('failed'), { description: tRoot(supportErrorKey(error)) });
      }
    }
  });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void form.handleSubmit();
      }}
      className='border-z-line-soft border-t pt-5'
    >
      <label htmlFor={inputId} className={zText.label}>
        {t('label')}
      </label>
      <form.AppField name='body'>
        {(field) => (
          <>
            <textarea
              id={inputId}
              rows={4}
              value={field.state.value}
              disabled={reply.isPending}
              maxLength={SUPPORT_MAX_LENGTH.body}
              onChange={(e) => field.handleChange(e.target.value)}
              className={cn(zFieldClass, 'h-auto resize-y py-3')}
            />
            <div className='mt-3 flex justify-end'>
              <ZButton
                type='submit'
                variant='primary'
                disabled={reply.isPending || !field.state.value.trim()}
                aria-busy={reply.isPending}
              >
                <Icons.zSend size={16} /> {reply.isPending ? t('sending') : t('send')}
              </ZButton>
            </div>
          </>
        )}
      </form.AppField>
    </form>
  );
}
