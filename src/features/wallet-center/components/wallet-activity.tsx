'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';

import { ZSegmented } from '@/components/zentrix/primitives';
import { useHashTarget } from '@/hooks/use-hash-target';
import { cn } from '@/lib/utils';

import { LEDGER_ID } from '../constants';

enum ActivityTab {
  HISTORY = 'history',
  LEDGER = 'ledger'
}

interface WalletActivityProps {
  history: React.ReactNode;
  ledger: React.ReactNode;
}

/** Withdrawals and balance changes: stacked on wide screens, one tab at a time on phones. */
export function WalletActivity({ history, ledger }: WalletActivityProps) {
  const t = useTranslations('walletCenter');
  const tLedger = useTranslations('settingsCenter.ledger');
  const [tab, setTab] = React.useState(ActivityTab.HISTORY);
  useHashTarget(LEDGER_ID, () => setTab(ActivityTab.LEDGER));

  return (
    <>
      <div className='col-span-12 min-[701px]:hidden'>
        <ZSegmented
          ariaLabel={t('phone.activityLabel')}
          value={tab}
          onValueChange={setTab}
          options={[
            { value: ActivityTab.HISTORY, label: t('history.title') },
            { value: ActivityTab.LEDGER, label: tLedger('title') }
          ]}
          className='w-full [&>button]:flex-1 [&>button]:px-2'
        />
      </div>
      <div
        className={cn('col-span-12 min-w-0', tab !== ActivityTab.HISTORY && 'max-[700px]:hidden')}
      >
        {history}
      </div>
      <div
        className={cn('col-span-12 min-w-0', tab !== ActivityTab.LEDGER && 'max-[700px]:hidden')}
      >
        {ledger}
      </div>
    </>
  );
}
