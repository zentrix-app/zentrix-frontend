'use client';

import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { ZButton, ZCard, ZCardBody, ZKv, zText } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import type { BranchReferral } from '../types';

const EMPTY_CODE_PLACEHOLDER = '—';

interface BranchReferralCardProps {
  referral: BranchReferral;
}

export function BranchReferralCard({ referral }: BranchReferralCardProps) {
  const t = useTranslations('network.branch.referral');

  const hasCode = referral.code.length > 0;

  async function handleCopy(): Promise<void> {
    if (!hasCode) return;
    try {
      await navigator.clipboard.writeText(referral.code);
      toast.success(t('copied', { code: referral.code }));
    } catch {
      toast.error(t('copyFailed'));
    }
  }

  return (
    <ZCard aria-label={t('title')}>
      <ZCardBody className='gap-3 p-6'>
        <div className={cn(zText.label, 'm-0')}>{t('title')}</div>
        <div className='border-z-line bg-z-sunken flex items-center justify-between gap-3 rounded-[14px] border px-4 py-3'>
          <span className='num truncate font-mono text-[26px] leading-[1.2] font-bold tracking-[0.04em]'>
            {hasCode ? referral.code : EMPTY_CODE_PLACEHOLDER}
          </span>
          <ZButton size='sm' onClick={handleCopy} disabled={!hasCode}>
            <Icons.zCopy size={14} />
            {t('copy')}
          </ZButton>
        </div>
        <div className='text-z-muted flex gap-2 text-[11px]'>
          <Icons.zInfo size={14} className='shrink-0' />
          <span>{t('description')}</span>
        </div>
        <ZKv
          className='pb-0'
          label={t('linkedThisMonth')}
          value={
            <b className='text-z-up-text'>
              {t('linkedCount', { count: referral.linkedThisMonth })}
            </b>
          }
        />
      </ZCardBody>
    </ZCard>
  );
}
