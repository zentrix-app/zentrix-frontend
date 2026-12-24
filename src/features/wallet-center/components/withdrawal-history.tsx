'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { MotionSwap } from '@/components/zentrix/motion';
import { ZPagination } from '@/components/zentrix/pagination';
import type { PaginationMeta } from '@/lib/services/service-types';

import {
  ZCard,
  ZCardHeader,
  ZPill,
  ZSegmented,
  ZTable,
  ZTd,
  ZTh,
  zText,
  type ZSpan,
  type ZTone
} from '@/components/zentrix/primitives';
import { formatAmount } from '@/lib/format-number';
import { cn } from '@/lib/utils';

import { WithdrawalFilter, WithdrawalStatus, type WithdrawalRecord } from '../types';
import { truncateHex } from '@/lib/format-address';
import { bscTxUrl } from '../format';

interface WithdrawalHistoryProps {
  rows: WithdrawalRecord[];
  pagination?: PaginationMeta;
  onPageChange?: (page: number) => void;
  span?: ZSpan;
}

const STATUS_TONE: Record<WithdrawalStatus, ZTone> = {
  [WithdrawalStatus.PENDING_APPROVAL]: 'warn',
  [WithdrawalStatus.CONFIRMING]: 'info',
  [WithdrawalStatus.UNDER_REVIEW]: 'warn',
  [WithdrawalStatus.SUCCESS]: 'up',
  [WithdrawalStatus.FAILED_REFUNDED]: 'down',
  [WithdrawalStatus.FAILED_BEFORE_SEND]: 'down'
};

const FAILED_STATUSES: ReadonlySet<WithdrawalStatus> = new Set([
  WithdrawalStatus.FAILED_REFUNDED,
  WithdrawalStatus.FAILED_BEFORE_SEND
]);

const RUNNING_STATUSES: ReadonlySet<WithdrawalStatus> = new Set([
  WithdrawalStatus.PENDING_APPROVAL,
  WithdrawalStatus.CONFIRMING,
  WithdrawalStatus.UNDER_REVIEW
]);

const FILTER_MATCH: Record<WithdrawalFilter, (status: WithdrawalStatus) => boolean> = {
  [WithdrawalFilter.ALL]: () => true,
  [WithdrawalFilter.RUNNING]: (status) => RUNNING_STATUSES.has(status),
  [WithdrawalFilter.FAILED]: (status) => FAILED_STATUSES.has(status)
};

const FILTER_VALUES = Object.values(WithdrawalFilter);

export function WithdrawalHistory({
  rows,
  pagination,
  onPageChange,
  span = 8
}: WithdrawalHistoryProps) {
  const t = useTranslations('walletCenter.history');
  const [filter, setFilter] = React.useState<WithdrawalFilter>(WithdrawalFilter.ALL);

  const visible = rows.filter((row) => FILTER_MATCH[filter](row.status));
  const options = FILTER_VALUES.map((value) => ({
    value,
    label: t(`filters.${value}`)
  }));

  return (
    <ZCard span={span} aria-label={t('ariaLabel')}>
      <ZCardHeader
        title={t('title')}
        action={
          <ZSegmented
            value={filter}
            onValueChange={setFilter}
            options={options}
            ariaLabel={t('filterLabel')}
          />
        }
      />
      <MotionSwap swapKey={filter} className='mt-3'>
        <ZTable>
          <thead>
            <tr>
              <ZTh>{t('columns.code')}</ZTh>
              <ZTh>{t('columns.time')}</ZTh>
              <ZTh align='right'>{t('columns.amount')}</ZTh>
              <ZTh align='right'>{t('columns.received')}</ZTh>
              <ZTh>{t('columns.status')}</ZTh>
              <ZTh>{t('columns.tx')}</ZTh>
            </tr>
          </thead>
          <tbody>
            {visible.map((row, idx) => (
              <tr key={row.id ? `${row.id}-${row.status}` : `${row.code}-${idx}`}>
                <ZTd className={cn(zText.mono, 'font-bold')}>
                  {row.code}
                  {row.isAuto && (
                    <ZPill tone='neu' className='ml-2 h-5 text-[11px]'>
                      {t('auto')}
                    </ZPill>
                  )}
                </ZTd>
                <ZTd className='num text-z-muted'>{row.createdAt}</ZTd>
                <ZTd align='right' className='font-bold'>
                  {formatAmount(row.amount)}
                </ZTd>
                <ZTd align='right' className='text-z-text2'>
                  {formatAmount(row.received)}
                </ZTd>
                <ZTd>
                  <ZPill tone={STATUS_TONE[row.status]} dot>
                    {row.confirmations
                      ? t(`status.${row.status}`, { ...row.confirmations })
                      : t(`status.${row.status}`)}
                  </ZPill>
                  {row.refundReason && (
                    <div className='text-z-muted mt-1 text-[11px]'>
                      {t(`refundReason.${row.refundReason}`)}
                    </div>
                  )}
                </ZTd>
                <ZTd className={cn(zText.mono, 'text-z-muted')}>
                  {row.txHash ? (
                    <a
                      href={bscTxUrl(row.txHash)}
                      target='_blank'
                      rel='noopener noreferrer'
                      aria-label={t('viewTx', { hash: truncateHex(row.txHash) })}
                      className='hover:text-z-fg'
                    >
                      {truncateHex(row.txHash)}
                    </a>
                  ) : (
                    '—'
                  )}
                </ZTd>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <ZTd colSpan={6} className='text-z-muted text-center'>
                  {t('empty')}
                </ZTd>
              </tr>
            )}
          </tbody>
        </ZTable>
        <ZPagination pagination={pagination} onPageChange={onPageChange} className='px-0' />
      </MotionSwap>
    </ZCard>
  );
}
