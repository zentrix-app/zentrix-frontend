'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle
} from '@/components/ui/dialog';
import { useAppForm } from '@/components/ui/tanstack-form';
import { fieldAria, ZFormField, ZNativeSelect } from '@/components/zentrix/form-field';
import { ZButton, zFieldClass } from '@/components/zentrix/primitives';
import { supportTicketHref } from '@/config/routes';
import { cn } from '@/lib/utils';
import { SUPPORT_CATEGORIES, SUPPORT_MAX_LENGTH } from '../constants';
import { supportErrorKey } from '../errors';
import { useCreateTicket } from '../queries';
import { SupportCategory, type NewSupportTicket } from '../types';

type RequiredField = 'subject' | 'body';

interface NewTicketDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prefill: Pick<NewSupportTicket, 'category' | 'reference'> | null;
}

export function NewTicketDialog({ open, onOpenChange, prefill }: NewTicketDialogProps) {
  const t = useTranslations('support.form');
  const tRoot = useTranslations();
  const router = useRouter();
  const createTicket = useCreateTicket();
  const formId = React.useId();
  const [missing, setMissing] = React.useState<ReadonlySet<RequiredField>>(new Set());

  const form = useAppForm({
    defaultValues: {
      category: prefill?.category ?? SupportCategory.WITHDRAWAL,
      reference: prefill?.reference ?? '',
      subject: '',
      body: ''
    } satisfies NewSupportTicket as NewSupportTicket,
    onSubmit: async ({ value }) => {
      const ticket: NewSupportTicket = {
        category: value.category,
        reference: value.reference.trim(),
        subject: value.subject.trim(),
        body: value.body.trim()
      };
      const empty = (['subject', 'body'] as const).filter((field) => !ticket[field]);
      setMissing(new Set(empty));
      if (empty.length > 0) return;
      try {
        const id = await createTicket.mutateAsync(ticket);
        toast.success(t('sent'));
        router.push(supportTicketHref(id));
      } catch (error) {
        toast.error(t('failed'), { description: tRoot(supportErrorKey(error)) });
      }
    }
  });

  // Stays locked while the new ticket's page opens, or a second click would send it twice
  const pending = createTicket.isPending || createTicket.isSuccess;
  const errorOf = (field: RequiredField) => (missing.has(field) ? t(`required.${field}`) : null);
  const clearMissing = (field: RequiredField) =>
    setMissing((prev) => new Set([...prev].filter((item) => item !== field)));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='bg-z-surface border-z-line2 shadow-z-pop max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto rounded-2xl p-0 sm:max-w-[520px] [&>button:last-child]:hidden'>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            void form.handleSubmit();
          }}
        >
          <div className='flex flex-col gap-5 p-5'>
            <div>
              <DialogTitle className='m-0 text-[16px] leading-[1.4] font-semibold'>
                {t('title')}
              </DialogTitle>
              <DialogDescription className='text-z-muted mt-0.5 text-[13px]'>
                {t('description')}
              </DialogDescription>
            </div>
            <div className='grid gap-5 min-[560px]:grid-cols-2'>
              <form.AppField name='category'>
                {(field) => (
                  <ZFormField id={`${formId}-category`} label={t('category')}>
                    <ZNativeSelect
                      id={`${formId}-category`}
                      value={field.state.value}
                      disabled={pending}
                      onChange={(e) => field.handleChange(e.target.value as SupportCategory)}
                    >
                      {SUPPORT_CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                          {tRoot(`support.category.${category}`)}
                        </option>
                      ))}
                    </ZNativeSelect>
                  </ZFormField>
                )}
              </form.AppField>
              <form.AppField name='reference'>
                {(field) => (
                  <ZFormField id={`${formId}-reference`} label={t('reference')}>
                    <input
                      id={`${formId}-reference`}
                      value={field.state.value}
                      disabled={pending}
                      maxLength={SUPPORT_MAX_LENGTH.reference}
                      placeholder={t('referencePlaceholder')}
                      autoComplete='off'
                      spellCheck={false}
                      onChange={(e) => field.handleChange(e.target.value)}
                      className={zFieldClass}
                    />
                  </ZFormField>
                )}
              </form.AppField>
            </div>
            <form.AppField name='subject'>
              {(field) => (
                <ZFormField
                  id={`${formId}-subject`}
                  label={t('subject')}
                  error={errorOf('subject')}
                >
                  <input
                    id={`${formId}-subject`}
                    value={field.state.value}
                    disabled={pending}
                    maxLength={SUPPORT_MAX_LENGTH.subject}
                    onChange={(e) => {
                      field.handleChange(e.target.value);
                      clearMissing('subject');
                    }}
                    className={cn(zFieldClass, missing.has('subject') && 'border-z-down')}
                    {...fieldAria(`${formId}-subject`, errorOf('subject'))}
                  />
                </ZFormField>
              )}
            </form.AppField>
            <form.AppField name='body'>
              {(field) => (
                <ZFormField
                  id={`${formId}-body`}
                  label={t('body')}
                  error={errorOf('body')}
                  hint={t('bodyHint')}
                >
                  <textarea
                    id={`${formId}-body`}
                    rows={5}
                    value={field.state.value}
                    disabled={pending}
                    maxLength={SUPPORT_MAX_LENGTH.body}
                    onChange={(e) => {
                      field.handleChange(e.target.value);
                      clearMissing('body');
                    }}
                    className={cn(
                      zFieldClass,
                      'h-auto resize-y py-3',
                      missing.has('body') && 'border-z-down'
                    )}
                    {...fieldAria(`${formId}-body`, errorOf('body'), true)}
                  />
                </ZFormField>
              )}
            </form.AppField>
          </div>
          <div className='border-z-line flex justify-end gap-2 border-t px-5 py-4'>
            <DialogClose asChild>
              <ZButton disabled={pending}>{tRoot('common.cancel')}</ZButton>
            </DialogClose>
            <ZButton type='submit' variant='primary' disabled={pending} aria-busy={pending}>
              {pending ? t('sending') : t('send')}
            </ZButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
