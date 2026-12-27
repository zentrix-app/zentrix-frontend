'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { zText } from '@/components/zentrix/primitives';
import { useHashTarget } from '@/hooks/use-hash-target';
import { truncateHex } from '@/lib/format-address';
import { isUnsupportedEndpointError } from '@/lib/services/api-error';
import { cn } from '@/lib/utils';

import { PAYOUT_WALLETS_ID } from '../constants';
import { useAutoWithdrawConfig } from '../queries';
import type { PayoutWallet, PayoutWalletDto } from '../types';
import { AutoWithdrawSection } from './auto-withdraw-section';
import { PayoutWalletList } from './payout-wallet-list';

interface PayoutSettingsProps {
  payoutWallet: PayoutWallet | null;
  wallets?: PayoutWalletDto[];
  tenantId?: string;
  tenantUserId?: string;
  onAddWallet: () => void;
}

/** Payout wallets and auto-withdraw; phones collapse them to one row that still shows problems. */
export function PayoutSettings({
  payoutWallet,
  wallets,
  tenantId,
  tenantUserId,
  onAddWallet
}: PayoutSettingsProps) {
  const t = useTranslations('walletCenter.phone.settings');
  const contentId = React.useId();
  const [open, setOpen] = React.useState(false);
  const { data: auto, error: autoError } = useAutoWithdrawConfig(tenantId, tenantUserId);
  useHashTarget(PAYOUT_WALLETS_ID, () => setOpen(true));

  // Only an explicit false from the backend means the platform switched it off
  const paused = auto?.available === false;
  const loadFailed = autoError !== null && !isUnsupportedEndpointError(autoError);
  const needsAttention = loadFailed || (Boolean(auto?.lastError) && !paused);
  const autoLabel = auto && t(paused ? 'autoPaused' : auto.enabled ? 'autoOn' : 'autoOff');

  return (
    <div className='border-z-line-soft border-t pt-5 max-[700px]:pt-2'>
      <button
        type='button'
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((value) => !value)}
        className='focus-visible:outline-z-primary flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg border-0 bg-transparent p-0 text-left focus-visible:outline-2 min-[701px]:hidden'
      >
        <span className='min-w-0 flex-1'>
          <span className='block text-[13px] font-semibold'>{t('title')}</span>
          <span className='text-z-muted block truncate text-[12px]'>
            {payoutWallet && (
              <span className={zText.mono}>{truncateHex(payoutWallet.address)}</span>
            )}
            {payoutWallet && autoLabel && ' · '}
            {autoLabel}
          </span>
          {needsAttention && (
            <span className='text-z-warn-text block text-[12px]'>{t('autoProblem')}</span>
          )}
        </span>
        <Icons.chevronDown
          size={16}
          className={cn(
            'text-z-muted shrink-0 transition-transform duration-200 motion-reduce:transition-none',
            open && 'rotate-180'
          )}
        />
      </button>
      <div
        id={contentId}
        className={cn('flex flex-col gap-2.5 max-[700px]:mt-2', !open && 'max-[700px]:hidden')}
      >
        <PayoutWalletList wallets={wallets} activeId={payoutWallet?.id} onAdd={onAddWallet} />
        <AutoWithdrawSection
          payoutWallet={payoutWallet}
          tenantId={tenantId}
          tenantUserId={tenantUserId}
        />
      </div>
    </div>
  );
}
