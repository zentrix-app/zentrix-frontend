'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { ZKv, zText } from '@/components/zentrix/primitives';
import { truncateHex } from '@/lib/format-address';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { UNKNOWN_VALUE } from '../constants';
import { formatBalance } from '../format';

interface WithdrawSummaryProps {
  // Where the money goes; a wallet still cooling down is not used
  address?: string;
  // Null until the backend's fee is known
  networkFee: number | null;
  receive: number | null;
  after: number;
}

export function WithdrawSummary({ address, networkFee, receive, after }: WithdrawSummaryProps) {
  const t = useTranslations('walletCenter.form');

  return (
    <div className='border-z-line rounded-[14px] border px-3.5 py-1'>
      {address && (
        <ZKv
          className='text-[12px]'
          label={t('payoutWallet')}
          value={
            <span className={zText.mono} title={address}>
              {truncateHex(address)}
            </span>
          }
        />
      )}
      <ZKv
        className='text-[12px]'
        label={t('summaryFee')}
        value={
          networkFee === null
            ? UNKNOWN_VALUE
            : t('summaryValue', { amount: formatSigned(-networkFee) })
        }
      />
      <ZKv
        className='text-[12px]'
        label={t('summaryAfter')}
        value={t('summaryValue', { amount: formatBalance(after) })}
      />
      <ZKv
        className='[&>span:first-child]:text-z-fg [&>span:first-child]:font-semibold [&>span:last-child]:text-[18px] [&>span:last-child]:font-extrabold'
        label={t('summaryReceive')}
        value={
          receive === null ? UNKNOWN_VALUE : t('summaryValue', { amount: formatAmount(receive) })
        }
      />
    </div>
  );
}
