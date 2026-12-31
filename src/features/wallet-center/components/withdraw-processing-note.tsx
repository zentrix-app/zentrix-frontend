'use client';

import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { ZButton, ZNote } from '@/components/zentrix/primitives';

import { formatLimit } from '../format';
import { LimitsState, type WithdrawConfig } from '../types';

interface WithdrawProcessingNoteProps {
  config: WithdrawConfig | null;
  limitsState: LimitsState;
  needsApproval: boolean;
  onRetryLimits?: () => void;
}

// What happens after submit; a processing time is promised only when the limits are known
export function WithdrawProcessingNote({
  config,
  limitsState,
  needsApproval,
  onRetryLimits
}: WithdrawProcessingNoteProps) {
  const t = useTranslations('walletCenter.form');

  function approvalText(): string {
    const threshold = formatLimit(config?.approvalThreshold ?? 0);
    return config?.autoApproveRemaining === undefined
      ? t('approvalNotice', { threshold })
      : t('approvalNoticeDaily', {
          threshold,
          remaining: formatLimit(config.autoApproveRemaining)
        });
  }

  if (limitsState === LimitsState.FAILED || needsApproval) {
    return (
      <ZNote
        id='withdraw-approval'
        role='status'
        className='text-z-text2 border-z-warn-soft bg-z-warn-soft'
      >
        <Icons.zInfo size={14} className='text-z-warn mt-0.5 shrink-0' />
        <span className='min-w-0 flex-1'>
          {needsApproval ? approvalText() : t('limitsUnknown')}
        </span>
        {!needsApproval && onRetryLimits && (
          <ZButton size='sm' type='button' onClick={onRetryLimits}>
            <Icons.refresh size={14} /> {t('limitsRetry')}
          </ZButton>
        )}
      </ZNote>
    );
  }

  return (
    <div className='text-z-muted flex items-start gap-2 text-[11px]'>
      <Icons.zInfo size={14} className='shrink-0' />
      <span>{limitsState === LimitsState.LOADING ? t('limitsLoading') : t('note')}</span>
    </div>
  );
}
