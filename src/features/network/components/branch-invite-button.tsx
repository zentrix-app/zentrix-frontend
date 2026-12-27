'use client';

import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZButton } from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { useCopyText } from '@/hooks/use-copy-text';

interface BranchInviteButtonProps {
  // Null while the real referral code is unknown; the action is disabled then
  code: string | null;
}

// Copies the sign-up link carrying the F1 referral code
export function BranchInviteButton({ code }: BranchInviteButtonProps) {
  const t = useTranslations('network.branch.actions');
  const copyText = useCopyText();

  async function handleInvite(): Promise<void> {
    if (!code) return;
    const link = `${window.location.origin}${ROUTES.AUTH.SIGN_UP}?ref=${encodeURIComponent(code)}`;
    await copyText(link, t('invited', { code }));
  }

  return (
    <ZButton
      variant='primary'
      onClick={handleInvite}
      disabled={!code}
      aria-label={t('invite')}
      className='max-[700px]:px-3'
    >
      <Icons.zUserPlus size={16} />
      <span className='max-[700px]:hidden'>{t('invite')}</span>
      <span className='min-[701px]:hidden'>{t('inviteShort')}</span>
    </ZButton>
  );
}
