'use client';

import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { ZButton } from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';

interface BranchInviteButtonProps {
  code: string;
}

// Copies the sign-up link carrying the F1 referral code
export function BranchInviteButton({ code }: BranchInviteButtonProps) {
  const t = useTranslations('network.branch.actions');

  async function handleInvite(): Promise<void> {
    const link = `${window.location.origin}${ROUTES.AUTH.SIGN_UP}?ref=${encodeURIComponent(code)}`;
    try {
      await navigator.clipboard.writeText(link);
      toast.success(t('invited', { code }));
    } catch {
      toast.error(t('copyFailed'));
    }
  }

  return (
    <ZButton variant='primary' onClick={handleInvite}>
      <Icons.zUserPlus size={16} />
      {t('invite')}
    </ZButton>
  );
}
