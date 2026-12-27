'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { MotionSwap } from '@/components/zentrix/motion';
import { ZPagination } from '@/components/zentrix/pagination';
import type { PaginationMeta } from '@/lib/services/service-types';

import {
  ZCard,
  ZCardHeader,
  ZSegmented,
  ZTable,
  ZTd,
  ZTh,
  zText,
  type ZSpan
} from '@/components/zentrix/primitives';
import { formatAmount } from '@/lib/format-number';
import { cn } from '@/lib/utils';

import { WithdrawalFilter, WithdrawalStatus, type WithdrawalRecord } from '../types';
import { WithdrawalHistoryCards } from './withdrawal-history-cards';
import { WithdrawalAutoPill, WithdrawalStatusCell, WithdrawalTxLink } from './withdrawal-row-parts';

interface WithdrawalHistoryProps {
  rows: WithdrawalRecord[];
  pagination?: PaginationMeta;
  onPageChange?: (page: number) => void;
  span?: ZSpan;
}

const FAILED_STATUSES: ReadonlySet<WithdrawalStatus> = new Set([
  WithdrawalStatus.FAILED_REFUNDED,
  WithdrawalStatus.FAILED_BEFORE_SEND,
  WithdrawalStatus.CANCELED
]);

const RUNNING_STATUSES: ReadonlySet<WithdrawalStatus> = new Set([
  WithdrawalStatus.PENDING_APPROVAL,
  WithdrawalStatus.QUEUED,
  WithdrawalStatus.CONFIRMING,
  WithdrawalStatus.UNDER_REVIEW,
  WithdrawalStatus.REFUNDING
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
        <ZTable wrapperClassName='max-[700px]:hidden'>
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
                  <WithdrawalAutoPill row={row} />
                </ZTd>
                <ZTd className='num text-z-muted'>{row.createdAt}</ZTd>
                <ZTd align='right' className='font-bold'>
                  {formatAmount(row.amount)}
                </ZTd>
                <ZTd align='right' className='text-z-text2'>
                  {formatAmount(row.received)}
                </ZTd>
                <ZTd>
                  <WithdrawalStatusCell row={row} />
                </ZTd>
                <ZTd className={cn(zText.mono, 'text-z-muted')}>
                  {row.txHash ? (
                    <WithdrawalTxLink hash={row.txHash} className='hover:text-z-fg' />
                  ) : (
                    '—'
                  )}
                </ZTd>
              </tr>
            ))}
          </tbody>
        </ZTable>
        <WithdrawalHistoryCards rows={visible} />
        {visible.length === 0 && (
          <div className='text-z-muted px-6 py-3.5 text-center'>{t('empty')}</div>
        )}
        <ZPagination
          pagination={pagination}
          onPageChange={onPageChange}
          className='px-6 max-[700px]:px-4'
        />
      </MotionSwap>
    </ZCard>
  );
}
