import { getTranslations } from 'next-intl/server';
import { AutoCount } from '@/components/zentrix/motion';

import { ZCard, ZCardBody, ZDot, zText } from '@/components/zentrix/primitives';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';

import type {
  RunningWithdrawal as RunningWithdrawalData,
  WalletBalances,
  WalletClawback,
  WithdrawConfig
} from '../api/types';
import { NegativeBalanceAlert } from './negative-balance-alert';
import { NoRunningWithdrawal } from './no-running-withdrawal';
import { RunningWithdrawal } from './running-withdrawal';

interface BalanceCardProps {
  balances: WalletBalances;
  config: WithdrawConfig;
  running: RunningWithdrawalData | null;
  lastClawback: WalletClawback | null;
}

interface BalanceStatProps {
  label: string;
  value: number;
  dotClassName: string;
}

function BalanceStat({ label, value, dotClassName }: BalanceStatProps) {
  return (
    <div className='bg-z-surface border-z-line min-w-[150px] rounded-2xl border px-[18px] py-3.5'>
      <div className='text-z-muted flex items-center gap-1.5 text-[11px]'>
        <ZDot className={dotClassName} />
        {label}
      </div>
      <div className='num mt-0.5 text-[20px] font-bold'>{formatAmount(value)}</div>
    </div>
  );
}

export async function BalanceCard({ balances, config, running, lastClawback }: BalanceCardProps) {
  const t = await getTranslations('walletCenter.balance');
  const negative = balances.available < 0;

  return (
    <ZCard tint span={8} aria-label={t('ariaLabel')}>
      <ZCardBody className='gap-5 p-6'>
        <div className='flex flex-wrap justify-between gap-5'>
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
              <span className={zText.unit}>{t('unit')}</span>
            </div>
            <div className='text-z-muted mt-1.5 text-[12px]'>
              {t('rules', {
                min: formatAmount(config.minAmount, 0),
                fee: formatAmount(config.networkFee)
              })}
            </div>
          </div>
          <div className='flex flex-wrap gap-3'>
            <BalanceStat
              label={t('processing')}
              value={balances.processing}
              dotClassName='text-z-info'
            />
            <BalanceStat
              label={t('withdrawn')}
              value={balances.withdrawn}
              dotClassName='text-z-up'
            />
          </div>
        </div>
        {negative && <NegativeBalanceAlert balance={balances.available} clawback={lastClawback} />}
        {running ? (
          <RunningWithdrawal withdrawal={running} />
        ) : (
          !negative && <NoRunningWithdrawal />
        )}
      </ZCardBody>
    </ZCard>
  );
}
