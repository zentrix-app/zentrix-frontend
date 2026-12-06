'use client';

import { useTranslations } from 'next-intl';
import { AutoCount } from '@/components/zentrix/motion';

import { ZCard, ZCardBody, ZDot, zText, type ZSpan } from '@/components/zentrix/primitives';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';

import type { PayoutWallet, WalletBalances } from '../types';
import { AutoWithdrawSection } from './auto-withdraw-section';
import { PayoutWalletRow } from './payout-wallet-row';

interface BalanceCardProps {
  balances: WalletBalances;
  payoutWallet?: PayoutWallet | null;
  tenantId?: string;
  tenantUserId?: string;
  onChangeWalletClick?: () => void;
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
    <div className='bg-z-surface border-z-line min-w-[140px] rounded-2xl border px-[18px] py-3.5'>
      <div className='text-z-muted flex items-center gap-1.5 text-[11px]'>
        <ZDot className={dotClassName} />
        {label}
      </div>
      <div className='mt-0.5 flex items-baseline gap-1.5'>
        <span className='num text-[20px] font-bold'>{formatAmount(value)}</span>
        <span className='text-z-muted text-[11px] font-medium'>{unit}</span>
      </div>
    </div>
  );
}

export function BalanceCard({
  balances,
  payoutWallet = null,
  tenantId,
  tenantUserId,
  onChangeWalletClick = () => undefined,
  span = 7
}: BalanceCardProps) {
  const t = useTranslations('walletCenter.balance');
  const negative = balances.available < 0;
  const unit = t('unit');

  return (
    <ZCard tint span={span} aria-label={t('ariaLabel')}>
      <ZCardBody className='flex h-full flex-col justify-between gap-6 p-6'>
        <div className='flex flex-wrap items-center justify-between gap-5'>
          <div>
            <div className={zText.eyebrow}>{t('available')}</div>
            <div className='mt-1.5 flex items-baseline gap-2.5'>
              <span className={cn(zText.big, negative && 'text-z-down')}>
                <AutoCount
                  text={
                    negative ? formatSigned(balances.available) : formatAmount(balances.available)
                  }
                />
              </span>
              <span className={zText.unit}>{unit}</span>
            </div>
          </div>
          <div className='flex flex-wrap gap-3'>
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
        <div className='border-z-line-soft flex flex-col gap-2.5 border-t pt-5'>
          <PayoutWalletRow wallet={payoutWallet} onChangeClick={onChangeWalletClick} />
          <AutoWithdrawSection
            payoutWallet={payoutWallet}
            tenantId={tenantId}
            tenantUserId={tenantUserId}
          />
        </div>
      </ZCardBody>
    </ZCard>
  );
}
