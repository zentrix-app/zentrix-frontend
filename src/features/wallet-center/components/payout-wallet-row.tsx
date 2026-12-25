'use client';

import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { ZIconTile, zText } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';

import { truncateHex } from '@/lib/format-address';
import type { PayoutWallet } from '../types';
import { TOUCH_TARGET } from '@/lib/touch-target';

interface PayoutWalletRowProps {
  wallet: PayoutWallet | null;
  onChangeClick: () => void;
}

export function PayoutWalletRow({ wallet, onChangeClick }: PayoutWalletRowProps) {
  const t = useTranslations('walletCenter.form');

  return (
    <div className='border-z-line bg-z-sunken flex items-center gap-3 rounded-[14px] border px-4 py-3'>
      <ZIconTile tone={wallet ? 'pri' : 'neu'} size='sm'>
        <Icons.zWallet size={16} />
      </ZIconTile>
      <div className='min-w-0 flex-1'>
        <div className='text-z-muted text-[11px] font-medium'>{t('payoutWallet')}</div>
        {wallet ? (
          <span
            className={cn(zText.mono, 'mt-0.5 block truncate text-[13px] font-bold')}
            title={wallet.address}
          >
            {truncateHex(wallet.address)}
          </span>
        ) : (
          <span className='text-z-text2 mt-0.5 block text-[13px] font-semibold'>
            {t('noWallet')}
          </span>
        )}
      </div>
      <button
        type='button'
        onClick={onChangeClick}
        className={cn(
          TOUCH_TARGET,
          zText.link,
          'shrink-0 cursor-pointer border-0 bg-transparent p-0 text-[12px] font-semibold'
        )}
      >
        {wallet ? t('change') : t('addWallet')}
      </button>
    </div>
  );
}
