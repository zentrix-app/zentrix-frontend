'use client';

import * as React from 'react';
import { useStore } from '@tanstack/react-form';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { DialogClose, DialogFooter } from '@/components/ui/dialog';
import { useAppForm, useFormFields } from '@/components/ui/tanstack-form';
import { ZButton } from '@/components/zentrix/primitives';
import { ApiError } from '@/lib/services/base.service';
import { FEEDBACK_MESSAGE_MAX_LENGTH } from '../constants';
import { readPageLocation } from '../page-location';
import { useSubmitFeedback } from '../queries';
import { FeedbackKind, type FeedbackDraft, type FeedbackTarget } from '../types';
import { FeedbackLocationField } from './feedback-location-field';

const HTTP_TOO_MANY_REQUESTS = 429;
const FEEDBACK_KINDS = Object.values(FeedbackKind);

interface FeedbackFormProps {
  // Kept by the parent, because the form unmounts with the dialog
  draftRef: React.RefObject<FeedbackDraft>;
  target: FeedbackTarget | null;
  onPickElement: () => void;
  onClearElement: () => void;
  onSubmitted: () => void;
}

export function FeedbackForm({
  draftRef,
  target,
  onPickElement,
  onClearElement,
  onSubmitted
}: FeedbackFormProps) {
  const t = useTranslations('feedback');
  const [currentPage] = React.useState(readPageLocation);
  const page = target?.page ?? currentPage;
  const { mutateAsync } = useSubmitFeedback();
  const { FormRadioGroupField, FormTextareaField } = useFormFields<FeedbackDraft>();
  const [initialDraft] = React.useState(() => draftRef.current);

  const form = useAppForm({
    defaultValues: initialDraft,
    listeners: {
      onChange: ({ formApi }) => {
        draftRef.current = formApi.state.values;
      }
    },
    onSubmit: async ({ value }) => {
      try {
        const { issueNumber } = await mutateAsync({
          kind: value.kind,
          message: value.message.trim(),
          pagePath: page.path,
          viewport: `${window.innerWidth}x${window.innerHeight}`,
          element: target?.element
        });
        toast.success(t('success', { number: String(issueNumber) }));
        onSubmitted();
      } catch (error: unknown) {
        // The dialog stays open and the draft is kept, so the text is not lost
        const isRateLimited =
          error instanceof ApiError && error.statusCode === HTTP_TOO_MANY_REQUESTS;
        toast.error(t(isRateLimited ? 'errors.rateLimited' : 'errors.generic'));
      }
    }
  });

  const kind = useStore(form.store, (state) => state.values.kind);

  return (
    <form.AppForm>
      <form.Form className='flex w-full flex-col gap-4'>
        <FormRadioGroupField
          name='kind'
          label={t('kindLabel')}
          options={FEEDBACK_KINDS.map((value) => ({ value, label: t(`kinds.${value}`) }))}
        />
        <FeedbackLocationField
          page={page}
          element={target?.element}
          onPick={onPickElement}
          onClear={onClearElement}
        />
        <FormTextareaField
          name='message'
          label={t('messageLabel')}
          placeholder={t(`messagePlaceholders.${kind}`)}
          description={t('privacyHint')}
          maxLength={FEEDBACK_MESSAGE_MAX_LENGTH}
          className='max-h-60 min-h-32'
          required
          validators={{
            onSubmit: ({ value }: { value: string }) =>
              value.trim() ? undefined : { message: t('errors.required') }
          }}
        />
        <DialogFooter>
          <DialogClose asChild>
            <ZButton>{t('cancel')}</ZButton>
          </DialogClose>
          <form.SubmitButton className='h-10 rounded-xl'>{t('submit')}</form.SubmitButton>
        </DialogFooter>
      </form.Form>
    </form.AppForm>
  );
}
