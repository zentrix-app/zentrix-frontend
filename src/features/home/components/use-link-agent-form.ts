'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';

import { useAppForm } from '@/components/ui/tanstack-form';
import { clearStoredReferralCode, getStoredReferralCode } from '@/features/auth/referral-storage';
import { useLinkReferral } from '@/features/network/queries';
import { useAppAuth } from '@/lib/auth';
import { saveFlashToast } from '@/lib/flash-toast';
import {
  LinkReferralErrorEnum,
  mapLinkReferralError,
  normalizeReferralCode
} from '../link-referral';

/** Referral-code form state: TanStack form, link mutation and the inline error. */
export function useLinkAgentForm() {
  const t = useTranslations('home.link');
  const { user, refreshUser } = useAppAuth();
  const linkMutation = useLinkReferral();
  const [error, setError] = React.useState<LinkReferralErrorEnum | null>(null);

  async function linkCode(code: string): Promise<void> {
    // Never link with fallback ids: wait for the signed-in user's tenant claims
    if (!user?.tenantId || !user?.tenantUserId) return setError(LinkReferralErrorEnum.GENERIC);
    try {
      await linkMutation.mutateAsync({
        tenantId: user.tenantId,
        tenantUserId: user.tenantUserId,
        referralCode: code
      });
    } catch (err: unknown) {
      setError(mapLinkReferralError(err));
      return;
    }
    clearStoredReferralCode();
    form.reset();
    await refreshUser?.();
    saveFlashToast({ title: t('success', { code }), description: t('successDesc') });
    window.location.reload();
  }

  const form = useAppForm({
    defaultValues: { referralCode: '' },
    onSubmit: async ({ value }) => {
      const code = normalizeReferralCode(value.referralCode);
      if (!code) return setError(LinkReferralErrorEnum.EMPTY);
      setError(null);
      await linkCode(code);
    }
  });

  React.useEffect(() => {
    const stored = getStoredReferralCode();
    if (stored && !form.state.values.referralCode) {
      form.setFieldValue('referralCode', stored);
    }
  }, [form]);

  return {
    form,
    error,
    clearError: () => setError(null),
    isPending: linkMutation.isPending
  };
}
