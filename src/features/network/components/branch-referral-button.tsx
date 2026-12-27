'use client';

import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZButton } from '@/components/zentrix/primitives';
import { useCopyText } from '@/hooks/use-copy-text';
import { cn } from '@/lib/utils';

const EMPTY_CODE_PLACEHOLDER = '—';

interface BranchReferralButtonProps {
  // Null while the real referral code is unknown; the action is disabled then
  code: string | null;
}

/** Compact header chip displaying the full F1 referral code with one-click copy. */
export function BranchReferralButton({ code }: BranchReferralButtonProps) {
  const t = useTranslations('network.branch.referral');
  const copyText = useCopyText();
  const hasCode = Boolean(code && code.length > 0);

  async function handleCopy(): Promise<void> {
    if (code) await copyText(code, t('copied', { code }));
  }

  return (
    <ZButton
      onClick={() => void handleCopy()}
      disabled={!hasCode}
      aria-label={hasCode && code ? t('copyAria', { code }) : t('title')}
    >
      <span className='text-z-muted text-[12px] font-medium max-[700px]:hidden'>{t('title')}</span>
      <span
        className={cn(
          'font-mono text-[15px] font-bold tracking-[0.04em]',
          hasCode && 'text-z-primary-text'
        )}
      >
        {hasCode ? code : EMPTY_CODE_PLACEHOLDER}
      </span>
      <Icons.zCopy size={14} className='text-z-muted' />
    </ZButton>
  );
}
