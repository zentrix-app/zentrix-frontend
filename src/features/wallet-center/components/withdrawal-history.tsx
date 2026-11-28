'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { MotionSwap } from '@/components/zentrix/motion';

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

import type { WithdrawalFilter, WithdrawalRecord, WithdrawalStatus } from '../types';
import { bscTxUrl, truncateHex } from '../format';

interface WithdrawalHistoryProps {
  rows: WithdrawalRecord[];
  span?: ZSpan;
}

const STATUS_TONE: Record<WithdrawalStatus, ZTone> = {
  confirming: 'info',
  success: 'up',
  failedRefunded: 'down',
  failedBeforeSend: 'down'
};

const FILTER_MATCH: Record<WithdrawalFilter, (status: WithdrawalStatus) => boolean> = {
  all: () => true,
  running: (status) => status === 'confirming',
  failed: (status) => status === 'failedRefunded' || status === 'failedBeforeSend'
};

export function WithdrawalHistory({ rows, span = 8 }: WithdrawalHistoryProps) {
  const t = useTranslations('walletCenter.history');
  const [filter, setFilter] = React.useState<WithdrawalFilter>('all');

  const visible = rows.filter((row) => FILTER_MATCH[filter](row.status));
  const options = (['all', 'running', 'failed'] as const).map((value) => ({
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
                <ZTd className={cn(zText.mono, 'font-bold')}>{row.code}</ZTd>
                <ZTd className='num text-z-muted'>{row.createdAt}</ZTd>
                <ZTd align='right' className='font-bold'>
                  {formatAmount(row.amount)}
                </ZTd>
                <ZTd align='right' className='text-z-text2'>
                  {formatAmount(row.received)}
                </ZTd>
                <ZTd>
                  <ZPill tone={STATUS_TONE[row.status]} dot>
                    {t(`status.${row.status}`, {
                      done: row.confirmations?.done ?? 0,
                      required: row.confirmations?.required ?? 0
                    })}
                  </ZPill>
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
      </MotionSwap>
    </ZCard>
  );
}
