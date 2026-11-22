'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { ZKv } from '@/components/zentrix/primitives';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { formatBalance } from '../format';

interface WithdrawSummaryProps {
  amount: number;
  networkFee: number;
  receive: number;
  after: number;
}

export function WithdrawSummary({ amount, networkFee, receive, after }: WithdrawSummaryProps) {
  const t = useTranslations('walletCenter.form');

  return (
    <div className='border-z-line rounded-[14px] border px-3.5 py-1'>
      <ZKv className='text-[12px]' label={t('summaryAmount')} value={formatAmount(amount)} />
      <ZKv className='text-[12px]' label={t('summaryFee')} value={formatSigned(-networkFee)} />
      <ZKv
        className='[&>span:first-child]:text-z-fg [&>span:first-child]:font-semibold [&>span:last-child]:text-[18px] [&>span:last-child]:font-extrabold'
        label={t('summaryReceive')}
        value={t('summaryReceiveValue', { amount: formatAmount(receive) })}
      />
      <ZKv className='text-[12px]' label={t('summaryAfter')} value={formatBalance(after)} />
    </div>
  );
}
