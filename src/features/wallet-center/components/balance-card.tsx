'use client';

import type * as React from 'react';
import { useTranslations } from 'next-intl';
import { AutoCount } from '@/components/zentrix/motion';

import { ZCard, ZCardBody, ZDot, zText, type ZSpan } from '@/components/zentrix/primitives';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';

import {
  PayoutWalletStatus,
  type PayoutWallet,
  type PayoutWalletDto,
  type WalletBalances
} from '../types';
import { PayoutSettings } from './payout-settings';

interface BalanceCardProps {
  balances: WalletBalances;
  // The wallet withdrawals go to right now
  payoutWallet?: PayoutWallet | null;
  wallets?: PayoutWalletDto[];
  tenantId?: string;
  tenantUserId?: string;
  onAddWallet?: () => void;
  // Main action shown under the balance
  action?: React.ReactNode;
  span?: ZSpan;
}

interface BalanceStatProps {
  label: string;
  value: number;
  dotClassName: string;
}

function BalanceStat({ label, value, dotClassName }: BalanceStatProps) {
  return (
    <div className='bg-z-surface border-z-line min-w-[140px] rounded-2xl border px-[18px] py-3.5 max-[700px]:min-w-0 max-[700px]:rounded-none max-[700px]:border-0 max-[700px]:border-l max-[700px]:bg-transparent max-[700px]:py-0 max-[700px]:pr-1 max-[700px]:pl-2.5 max-[700px]:first:border-l-0 max-[700px]:first:pl-0'>
      <div className='text-z-muted flex items-center gap-1.5 text-[11px] whitespace-nowrap'>
        <ZDot className={dotClassName} />
        {label}
      </div>
      <div className='num mt-0.5 text-[20px] font-bold max-[700px]:text-[14px]'>
        {formatAmount(value)}
      </div>
    </div>
  );
}

export function BalanceCard({
  balances,
  payoutWallet = null,
  wallets,
  tenantId,
  tenantUserId,
  onAddWallet = () => undefined,
  action,
  span = 7
}: BalanceCardProps) {
  const t = useTranslations('walletCenter.balance');
  const negative = balances.available < 0;
  // There is nothing to set up yet: the withdraw box says how to add the first wallet
  const hasNoWallet = wallets?.every((item) => item.status === PayoutWalletStatus.DISABLED);

  return (
    <ZCard tint span={span} aria-label={t('ariaLabel')}>
      <ZCardBody className='gap-6 p-6 max-[700px]:gap-3.5 max-[700px]:p-4'>
        <div className='flex flex-wrap items-center justify-between gap-5 max-[700px]:gap-3.5'>
          <div>
            <div className={zText.eyebrow}>{t('available')}</div>
            <div className='mt-1.5 flex items-baseline gap-2.5 max-[700px]:mt-0.5'>
              <span className={cn(zText.big, 'max-[700px]:text-[34px]', negative && 'text-z-down')}>
                <AutoCount
                  text={
                    negative ? formatSigned(balances.available) : formatAmount(balances.available)
                  }
                />
              </span>
              <span className={zText.unit}>{t('unit')}</span>
            </div>
          </div>
          {action}
          <div className='flex flex-wrap gap-3 max-[700px]:grid max-[700px]:w-full max-[700px]:auto-cols-fr max-[700px]:grid-flow-col max-[700px]:gap-0'>
            <BalanceStat label={t('held')} value={balances.held} dotClassName='text-z-warn' />
            {balances.processing !== 0 && (
              <BalanceStat
                label={t('processing')}
                value={balances.processing}
                dotClassName='text-z-info'
              />
            )}
            {balances.withdrawn !== 0 && (
              <BalanceStat
                label={t('withdrawn')}
                value={balances.withdrawn}
                dotClassName='text-z-up'
              />
            )}
          </div>
        </div>
        {balances.held > 0 && <p className='text-z-text2 m-0 text-[12px]'>{t('heldHint')}</p>}
        {!hasNoWallet && (
          <PayoutSettings
            payoutWallet={payoutWallet}
            wallets={wallets}
            tenantId={tenantId}
            tenantUserId={tenantUserId}
            onAddWallet={onAddWallet}
          />
        )}
      </ZCardBody>
    </ZCard>
  );
}
