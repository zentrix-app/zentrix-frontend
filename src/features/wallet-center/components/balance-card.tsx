'use client';

import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { AutoCount } from '@/components/zentrix/motion';

import { ZCard, ZCardBody, ZDot, zText, type ZSpan } from '@/components/zentrix/primitives';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';

import type { PayoutWallet, PayoutWalletDto, WalletBalances } from '../types';
import { AutoWithdrawSection } from './auto-withdraw-section';
import { PayoutWalletList } from './payout-wallet-list';

interface BalanceCardProps {
  balances: WalletBalances;
  // The wallet withdrawals go to right now
  payoutWallet?: PayoutWallet | null;
  wallets?: PayoutWalletDto[];
  tenantId?: string;
  tenantUserId?: string;
  onAddWallet?: () => void;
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
    <div className='bg-z-surface border-z-line min-w-[140px] rounded-2xl border px-[18px] max-[700px]:flex-1 py-3.5'>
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
  wallets,
  tenantId,
  tenantUserId,
  onAddWallet = () => undefined,
  span = 7
}: BalanceCardProps) {
  const t = useTranslations('walletCenter.balance');
  const negative = balances.available < 0;
  const unit = t('unit');

  return (
    <ZCard tint span={span} aria-label={t('ariaLabel')}>
      <ZCardBody className='flex h-full flex-col justify-between gap-6 p-6 max-[700px]:p-4'>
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
          <div className='flex flex-wrap gap-3 max-[700px]:w-full'>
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
        <p className='text-z-text2 m-0 flex items-start gap-2 text-[12px]'>
          <Icons.zInfo size={14} className='text-z-warn mt-0.5 shrink-0' />
          {t('heldHint')}
        </p>
        <div className='border-z-line-soft flex flex-col gap-2.5 border-t pt-5'>
          <PayoutWalletList wallets={wallets} activeId={payoutWallet?.id} onAdd={onAddWallet} />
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
