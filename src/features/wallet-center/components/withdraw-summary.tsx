'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { ZKv } from '@/components/zentrix/primitives';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { formatBalance } from '../format';

interface WithdrawSummaryProps {
  networkFee: number;
  receive: number;
  after: number;
}

export function WithdrawSummary({ networkFee, receive, after }: WithdrawSummaryProps) {
  const t = useTranslations('walletCenter.form');

  return (
    <div className='border-z-line rounded-[14px] border px-3.5 py-1'>
      <ZKv
        className='text-[12px]'
        label={t('summaryFee')}
        value={t('summaryValue', { amount: formatSigned(-networkFee) })}
      />
      <ZKv
        className='text-[12px]'
        label={t('summaryAfter')}
        value={t('summaryValue', { amount: formatBalance(after) })}
      />
      <ZKv
        className='[&>span:first-child]:text-z-fg [&>span:first-child]:font-semibold [&>span:last-child]:text-[18px] [&>span:last-child]:font-extrabold'
        label={t('summaryReceive')}
        value={t('summaryValue', { amount: formatAmount(receive) })}
      />
    </div>
  );
}
