'use client';

import { useTranslations } from 'next-intl';
import { zText } from '@/components/zentrix/primitives';
import { formatAmount } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import type { WithdrawalRecord } from '../types';
import { WithdrawalAutoPill, WithdrawalStatusCell, WithdrawalTxLink } from './withdrawal-row-parts';

/** Phone layout of the withdrawal history. */
export function WithdrawalHistoryCards({ rows }: { rows: WithdrawalRecord[] }) {
  const t = useTranslations('walletCenter.history');

  return (
    <ul className='divide-z-line-soft m-0 list-none divide-y p-0 min-[701px]:hidden'>
      {rows.map((row, idx) => (
        <li
          key={row.id ? `${row.id}-${row.status}` : `${row.code}-${idx}`}
          className='flex items-start justify-between gap-3 px-4 py-3.5'
        >
          <div className='min-w-0'>
            <div className={cn(zText.mono, 'truncate font-bold')}>
              {row.code}
              <WithdrawalAutoPill row={row} />
            </div>
            <div className='num text-z-muted mt-1 text-[12px]'>{row.createdAt}</div>
            {row.txHash && (
              <WithdrawalTxLink
                hash={row.txHash}
                className={cn(zText.mono, zText.link, 'inline-flex min-h-11 items-center')}
              />
            )}
          </div>
          <div className='text-right'>
            <div className='num text-[16px] font-bold'>{formatAmount(row.amount)}</div>
            <div className='num text-z-muted mt-0.5 mb-2 text-[12px]'>
              {t('columns.received')} {formatAmount(row.received)}
            </div>
            <WithdrawalStatusCell row={row} />
          </div>
        </li>
      ))}
    </ul>
  );
}
