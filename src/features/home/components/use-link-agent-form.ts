'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { useAppForm } from '@/components/ui/tanstack-form';
import { ACTIVE_TENANT } from '@/config/tenant';
import { useLinkReferral } from '@/features/network/queries';
import { useAppAuth } from '@/lib/auth';

export enum LinkAgentError {
  EMPTY = 'empty',
  MASTER = 'master',
  NOT_FOUND = 'notFound'
}

export const LINK_ERROR_KEY = new Map<LinkAgentError, string>([
  [LinkAgentError.EMPTY, 'errorEmpty'],
  [LinkAgentError.MASTER, 'errorMaster'],
  [LinkAgentError.NOT_FOUND, 'errorNotFound']
]);

const FALLBACK_TENANT_USER_ID = '10000000-0000-0000-0000-000000000003';

const ERROR_KEYWORDS: ReadonlyArray<{ keywords: readonly string[]; error: LinkAgentError }> = [
  { keywords: ['exist', 'not found'], error: LinkAgentError.NOT_FOUND },
  { keywords: ['master', 'f0'], error: LinkAgentError.MASTER }
];

function classifyLinkError(err: unknown): LinkAgentError | null {
  const message = (err instanceof Error ? err.message : String(err || '')).toLowerCase();
  return (
    ERROR_KEYWORDS.find(({ keywords }) => keywords.some((word) => message.includes(word)))?.error ??
    null
  );
}

/** Referral-code form state: TanStack form, link mutation and the inline error. */
export function useLinkAgentForm() {
  const t = useTranslations('home.link');
  const { user, refreshUser } = useAppAuth();
  const linkMutation = useLinkReferral();
  const [error, setError] = React.useState<LinkAgentError | null>(null);

  async function linkCode(code: string): Promise<void> {
    try {
      await linkMutation.mutateAsync({
        tenantId: user?.tenantId || ACTIVE_TENANT.id,
        tenantUserId: user?.tenantUserId || FALLBACK_TENANT_USER_ID,
        referralCode: code
      });
      toast.success(t('success', { code }), { description: t('successDesc') });
      form.reset();
      await refreshUser?.();
      window.location.reload();
    } catch (err: unknown) {
      const linkError = classifyLinkError(err);
      if (linkError) setError(linkError);
      else toast.error(err instanceof Error ? err.message : t('errorNotFound'));
    }
  }

  const form = useAppForm({
    defaultValues: { referralCode: '' },
    onSubmit: async ({ value }) => {
      const code = value.referralCode.trim().toUpperCase();
      if (!code) return setError(LinkAgentError.EMPTY);
      setError(null);
      await linkCode(code);
    }
  });

  return {
    form,
    error,
    clearError: () => setError(null),
    isPending: linkMutation.isPending
  };
}
