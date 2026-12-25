'use client';

import { useTranslations } from 'next-intl';
import { ZPill, type ZTone } from '@/components/zentrix/primitives';
import { truncateHex } from '@/lib/format-address';
import { bscTxUrl } from '../format';
import { WithdrawalStatus, type WithdrawalRecord } from '../types';
import { TOUCH_TARGET } from '@/lib/touch-target';
import { cn } from '@/lib/utils';

const STATUS_TONE: Record<WithdrawalStatus, ZTone> = {
  [WithdrawalStatus.PENDING_APPROVAL]: 'warn',
  [WithdrawalStatus.CONFIRMING]: 'info',
  [WithdrawalStatus.UNDER_REVIEW]: 'warn',
  [WithdrawalStatus.SUCCESS]: 'up',
  [WithdrawalStatus.FAILED_REFUNDED]: 'down',
  [WithdrawalStatus.FAILED_BEFORE_SEND]: 'down'
};

export function WithdrawalStatusCell({ row }: { row: WithdrawalRecord }) {
  const t = useTranslations('walletCenter.history');

  return (
    <>
      <ZPill tone={STATUS_TONE[row.status]} dot>
        {row.confirmations
          ? t(`status.${row.status}`, { ...row.confirmations })
          : t(`status.${row.status}`)}
      </ZPill>
      {row.refundReason && (
        <div className='text-z-muted mt-1 text-[11px]'>{t(`refundReason.${row.refundReason}`)}</div>
      )}
    </>
  );
}

/** Marks a withdrawal created by the auto-withdraw worker. */
export function WithdrawalAutoPill({ row }: { row: WithdrawalRecord }) {
  const t = useTranslations('walletCenter.history');
  if (!row.isAuto) return null;
  return (
    <ZPill tone='neu' className='ml-2 h-5 text-[11px]'>
      {t('auto')}
    </ZPill>
  );
}

export function WithdrawalTxLink({ hash, className }: { hash: string; className?: string }) {
  const t = useTranslations('walletCenter.history');

  return (
    <a
      href={bscTxUrl(hash)}
      target='_blank'
      rel='noopener noreferrer'
      aria-label={t('viewTx', { hash: truncateHex(hash) })}
      className={cn(TOUCH_TARGET, className)}
    >
      {truncateHex(hash)}
    </a>
  );
}
