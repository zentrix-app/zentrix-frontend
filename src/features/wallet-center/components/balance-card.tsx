'use client';

import type * as React from 'react';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { AutoCount } from '@/components/zentrix/motion';

import { ZCard, ZCardBody, ZDot, zText, type ZSpan } from '@/components/zentrix/primitives';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';

import type { PayoutWallet, PayoutWalletDto, WalletBalances } from '../types';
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
  unit: string;
  dotClassName: string;
}

function BalanceStat({ label, value, unit, dotClassName }: BalanceStatProps) {
  return (
    <div className='bg-z-surface border-z-line min-w-[140px] rounded-2xl border px-[18px] py-3.5 max-[700px]:min-w-0 max-[700px]:rounded-none max-[700px]:border-0 max-[700px]:border-l max-[700px]:bg-transparent max-[700px]:py-0 max-[700px]:pr-1 max-[700px]:pl-2.5 max-[700px]:first:border-l-0 max-[700px]:first:pl-0'>
      <div className='text-z-muted flex items-center gap-1.5 text-[11px] whitespace-nowrap'>
        <ZDot className={dotClassName} />
        {label}
      </div>
      <div className='mt-0.5 flex items-baseline gap-1.5'>
        <span className='num text-[20px] font-bold max-[700px]:text-[14px]'>
          {formatAmount(value)}
        </span>
        <span className='text-z-muted text-[11px] font-medium max-[700px]:hidden'>{unit}</span>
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
  const unit = t('unit');

  return (
    <ZCard tint span={span} aria-label={t('ariaLabel')}>
      <ZCardBody className='flex h-full flex-col justify-between gap-6 p-6 max-[700px]:gap-3.5 max-[700px]:p-4'>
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
              <span className={zText.unit}>{unit}</span>
            </div>
          </div>
          {action}
          <div className='flex flex-wrap gap-3 max-[700px]:grid max-[700px]:w-full max-[700px]:grid-cols-3 max-[700px]:gap-0'>
            <BalanceStat
              label={t('held')}
              value={balances.held}
              unit={unit}
              dotClassName='text-z-warn'
            />
            <BalanceStat
              label={t('processing')}
              value={balances.processing}
              unit={unit}
              dotClassName='text-z-info'
            />
            <BalanceStat
              label={t('withdrawn')}
              value={balances.withdrawn}
              unit={unit}
              dotClassName='text-z-up'
            />
          </div>
        </div>
        <p
          className={cn(
            'text-z-text2 m-0 flex items-start gap-2 text-[12px]',
            balances.held <= 0 && 'max-[700px]:hidden'
          )}
        >
          <Icons.zInfo size={14} className='text-z-warn mt-0.5 shrink-0' />
          {t('heldHint')}
        </p>
        <PayoutSettings
          payoutWallet={payoutWallet}
          wallets={wallets}
          tenantId={tenantId}
          tenantUserId={tenantUserId}
          onAddWallet={onAddWallet}
        />
      </ZCardBody>
    </ZCard>
  );
}
