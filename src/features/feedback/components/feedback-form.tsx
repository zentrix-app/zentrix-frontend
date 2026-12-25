'use client';

import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { DialogClose, DialogFooter } from '@/components/ui/dialog';
import { useAppForm, useFormFields } from '@/components/ui/tanstack-form';
import { ZButton } from '@/components/zentrix/primitives';
import { ApiError } from '@/lib/services/base.service';
import { FEEDBACK_MESSAGE_MAX_LENGTH, FEEDBACK_PAGE_PATH_MAX_LENGTH } from '../constants';
import { useSubmitFeedback } from '../queries';
import { FeedbackKind } from '../types';

const HTTP_TOO_MANY_REQUESTS = 429;
const FEEDBACK_KINDS = Object.values(FeedbackKind);

type FeedbackFormValues = { kind: FeedbackKind; message: string };

const DEFAULT_VALUES: FeedbackFormValues = { kind: FeedbackKind.BUG, message: '' };

export function FeedbackForm({ onSubmitted }: { onSubmitted: () => void }) {
  const t = useTranslations('feedback');
  const pathname = usePathname();
  const { mutateAsync } = useSubmitFeedback();
  const { FormRadioGroupField, FormTextareaField } = useFormFields<FeedbackFormValues>();

  const form = useAppForm({
    defaultValues: DEFAULT_VALUES,
    onSubmit: async ({ value }) => {
      try {
        const { issueNumber } = await mutateAsync({
          kind: value.kind,
          message: value.message.trim(),
          pagePath: pathname.slice(0, FEEDBACK_PAGE_PATH_MAX_LENGTH),
          viewport: `${window.innerWidth}x${window.innerHeight}`
        });
        toast.success(t('success', { number: String(issueNumber) }));
        onSubmitted();
      } catch (error: unknown) {
        // The dialog stays open so the text is not lost
        const isRateLimited =
          error instanceof ApiError && error.statusCode === HTTP_TOO_MANY_REQUESTS;
        toast.error(t(isRateLimited ? 'errors.rateLimited' : 'errors.generic'));
      }
    }
  });

  return (
    <form.AppForm>
      <form.Form className='flex w-full flex-col gap-4'>
        <FormRadioGroupField
          name='kind'
          label={t('kindLabel')}
          options={FEEDBACK_KINDS.map((kind) => ({ value: kind, label: t(`kinds.${kind}`) }))}
        />
        <FormTextareaField
          name='message'
          label={t('messageLabel')}
          placeholder={t('messagePlaceholder')}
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
