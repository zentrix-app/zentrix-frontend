'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { MotionSwap } from '@/components/zentrix/motion';
import { ZSegmented, type ZSpan } from '@/components/zentrix/primitives';
import type { WithdrawalRecord } from '../types';
import { IncomeKind, type LedgerEntry } from '@/features/settings-center/types';
import { WalletLoadError } from './wallet-load-error';
import { WithdrawalHistory } from './withdrawal-history';
import { BalanceLedger } from '@/features/settings-center/components/balance-ledger';

export type ActivityTab = 'withdrawals' | 'ledger';

interface FinancialActivityHubProps {
  withdrawals: WithdrawalRecord[];
  // History failed to load: show a retryable error instead of an empty list
  withdrawalsFailed?: boolean;
  onRetryWithdrawals?: () => void;
  ledgerEntries?: LedgerEntry[];
  incomeKind?: IncomeKind;
  span?: ZSpan;
}

export function FinancialActivityHub({
  withdrawals,
  withdrawalsFailed = false,
  onRetryWithdrawals = () => undefined,
  ledgerEntries = [],
  incomeKind = IncomeKind.COMMISSION,
  span: _span = 8
}: FinancialActivityHubProps) {
  const t = useTranslations('walletCenter.activityHub');
  const [tab, setTab] = React.useState<ActivityTab>('withdrawals');

  const hasLedger = ledgerEntries.length > 0;
  const activeTab: ActivityTab = hasLedger ? tab : 'withdrawals';

  const tabOptions: { value: ActivityTab; label: string }[] = [
    { value: 'withdrawals', label: t('tabs.withdrawals') },
    { value: 'ledger', label: t('tabs.ledger') }
  ];

  return (
    <div className='col-span-12 min-[1181px]:col-span-8 flex flex-col gap-3'>
      {hasLedger && (
        <div className='flex items-center justify-between'>
          <ZSegmented
            value={activeTab}
            onValueChange={(val) => setTab(val as ActivityTab)}
            options={tabOptions}
            ariaLabel={t('ariaLabel')}
          />
        </div>
      )}
      <MotionSwap swapKey={activeTab}>
        {activeTab === 'withdrawals' && withdrawalsFailed ? (
          <WalletLoadError span={12} onRetry={onRetryWithdrawals} />
        ) : activeTab === 'withdrawals' ? (
          <WithdrawalHistory rows={withdrawals} span={12} />
        ) : (
          <BalanceLedger entries={ledgerEntries} incomeKind={incomeKind} span={12} />
        )}
      </MotionSwap>
    </div>
  );
}
