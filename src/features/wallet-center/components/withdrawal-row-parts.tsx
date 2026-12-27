'use client';

import { useTranslations } from 'next-intl';
import { ZPill, type ZTone } from '@/components/zentrix/primitives';
import { SupportLink } from '@/features/support/components/support-link';
import { SupportCategory } from '@/features/support/types';
import { truncateHex } from '@/lib/format-address';
import { bscTxUrl } from '../format';
import { WithdrawalStatus, type WithdrawalRecord } from '../types';
import { TOUCH_TARGET } from '@/lib/touch-target';
import { cn } from '@/lib/utils';

const STATUS_TONE: Record<WithdrawalStatus, ZTone> = {
  [WithdrawalStatus.PENDING_APPROVAL]: 'warn',
  [WithdrawalStatus.QUEUED]: 'warn',
  [WithdrawalStatus.CONFIRMING]: 'info',
  [WithdrawalStatus.UNDER_REVIEW]: 'warn',
  [WithdrawalStatus.SUCCESS]: 'up',
  [WithdrawalStatus.REFUNDING]: 'warn',
  [WithdrawalStatus.FAILED_REFUNDED]: 'down',
  [WithdrawalStatus.FAILED_BEFORE_SEND]: 'down',
  [WithdrawalStatus.CANCELED]: 'neu'
};

// Running withdrawals have the same link in their own card
const SUPPORT_STATUSES: ReadonlySet<WithdrawalStatus> = new Set([
  WithdrawalStatus.FAILED_REFUNDED,
  WithdrawalStatus.FAILED_BEFORE_SEND
]);

const NOTE_CLASS =
  'text-z-muted mt-1 max-w-[320px] text-[11px] break-words whitespace-normal max-[700px]:ml-auto max-[700px]:max-w-[200px]';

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
        <div className={NOTE_CLASS}>{t(`refundReason.${row.refundReason}`)}</div>
      )}
      {row.refundNote && (
        <div className={NOTE_CLASS}>{t('refundNote', { reason: row.refundNote })}</div>
      )}
      {SUPPORT_STATUSES.has(row.status) && row.id && (
        <div className='mt-1'>
          <SupportLink category={SupportCategory.WITHDRAWAL} reference={row.id} />
        </div>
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
