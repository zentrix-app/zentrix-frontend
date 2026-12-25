'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { useAppForm } from '@/components/ui/tanstack-form';
import { ApiError } from '@/lib/services/api-error';
import { loadErrorReason } from '@/lib/services/load-error';
import { EMPTY_KYC_FORM } from '../constants';
import { useSubmitKyc } from '../queries';
import type { KycField, KycFormErrors } from '../types';
import { validateKycForm } from '../validate';

const INVALID_INPUT_STATUSES: ReadonlySet<number> = new Set([400, 413, 415, 422]);
const HTTP_CONFLICT = 409;

export function useKycForm() {
  const t = useTranslations('kyc.form');
  const tCommon = useTranslations('common');
  const submitKyc = useSubmitKyc();
  const [errors, setErrors] = React.useState<KycFormErrors>({});

  function failureText(error: unknown): string {
    const status = error instanceof ApiError ? error.statusCode : null;
    if (status === HTTP_CONFLICT) return t('alreadySent');
    if (status !== null && INVALID_INPUT_STATUSES.has(status)) return t('refused');
    return tCommon(`loadErrors.${loadErrorReason(error)}`);
  }

  const form = useAppForm({
    defaultValues: EMPTY_KYC_FORM,
    onSubmit: async ({ value }) => {
      const found = validateKycForm(value);
      setErrors(found);
      const [firstInvalid] = Object.keys(found);
      if (firstInvalid) {
        document.getElementById(kycInputId(firstInvalid as KycField))?.focus();
        return;
      }
      try {
        await submitKyc.mutateAsync(value);
        toast.success(t('sent'));
      } catch (error) {
        toast.error(t('sendFailed'), { description: failureText(error) });
      }
    }
  });

  const clearError = (field: KycField) =>
    setErrors(({ [field]: _cleared, ...rest }) => rest as KycFormErrors);

  return { form, errors, clearError, isPending: submitKyc.isPending };
}

export const kycInputId = (field: KycField): string => `kyc-${field}`;
