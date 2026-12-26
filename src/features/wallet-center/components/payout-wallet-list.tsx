'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { Icons } from '@/components/icons';
import { ConfirmDialog } from '@/components/zentrix/confirm-dialog';
import { ZIconTile, ZPill, zText } from '@/components/zentrix/primitives';
import { formatDateTime } from '@/lib/format-date';
import { truncateHex } from '@/lib/format-address';
import { ApiError } from '@/lib/services/api-error';
import { loadErrorReason } from '@/lib/services/load-error';
import { TOUCH_TARGET } from '@/lib/touch-target';
import { cn } from '@/lib/utils';

import { PAYOUT_WALLETS_ID } from '../constants';
import { isCoolingDown } from '../mappers';
import { useRemovePayoutWallet } from '../queries';
import { PayoutWalletStatus, type PayoutWalletDto } from '../types';

const WALLET_IN_USE_CODE = 'wallet_in_use';

interface PayoutWalletListProps {
  // Undefined while loading or after a failed load
  wallets?: PayoutWalletDto[];
  // The wallet withdrawals go to right now
  activeId?: string;
  onAdd: () => void;
}

export function PayoutWalletList({ wallets, activeId, onAdd }: PayoutWalletListProps) {
  const t = useTranslations('walletCenter.payoutWallets');
  const tCommon = useTranslations('common');
  const removeWallet = useRemovePayoutWallet();
  const [removing, setRemoving] = React.useState<PayoutWalletDto | null>(null);
  const visible = wallets?.filter((item) => item.status !== PayoutWalletStatus.DISABLED);

  async function handleRemove(wallet: PayoutWalletDto): Promise<void> {
    try {
      await removeWallet.mutateAsync(wallet.id);
      toast.success(t('removed'));
    } catch (error) {
      const inUse = error instanceof ApiError && error.code === WALLET_IN_USE_CODE;
      toast.error(t('removeFailed'), {
        description: inUse ? t('inUse') : tCommon(`loadErrors.${loadErrorReason(error)}`)
      });
    }
    setRemoving(null);
  }

  return (
    <div
      id={PAYOUT_WALLETS_ID}
      className='border-z-line bg-z-sunken scroll-mt-4 max-[900px]:scroll-mt-20 rounded-[14px] border px-4 py-1'
    >
      <div className='flex items-center justify-between gap-3 py-2.5'>
        <span className='text-z-muted text-[12px] font-medium'>{t('title')}</span>
        <button
          type='button'
          onClick={onAdd}
          className={cn(
            TOUCH_TARGET,
            zText.link,
            'shrink-0 cursor-pointer border-0 bg-transparent p-0 text-[12px] font-semibold'
          )}
        >
          {t('add')}
        </button>
      </div>
      {visible?.length === 0 && (
        <p className='border-z-line-soft text-z-text2 m-0 border-t py-3 text-[13px]'>
          {t('empty')}
        </p>
      )}
      <ul className='m-0 list-none p-0'>
        {visible?.map((wallet) => (
          <li
            key={wallet.id}
            className='border-z-line-soft flex items-center gap-3 border-t py-2.5'
          >
            <ZIconTile tone={wallet.id === activeId ? 'pri' : 'neu'} size='sm'>
              <Icons.zWallet size={16} />
            </ZIconTile>
            <div className='min-w-0 flex-1'>
              <div className='flex flex-wrap items-center gap-x-2 gap-y-1'>
                <span className={cn(zText.mono, 'text-[13px] font-bold')} title={wallet.address}>
                  {truncateHex(wallet.address)}
                </span>
                {wallet.status === PayoutWalletStatus.PENDING_OTP && (
                  <ZPill tone='warn' className='h-5 text-[11px]'>
                    {t('unverified')}
                  </ZPill>
                )}
                {wallet.id === activeId && !isCoolingDown(wallet) && (
                  <ZPill tone='up' className='h-5 text-[11px]'>
                    {t('active')}
                  </ZPill>
                )}
              </div>
              {wallet.usableAt && isCoolingDown(wallet) && (
                <span className='num text-z-warn-text mt-0.5 block text-[12px]'>
                  {t('usableAt', { time: formatDateTime(wallet.usableAt) })}
                </span>
              )}
            </div>
            <button
              type='button'
              aria-label={t('removeAria', { address: truncateHex(wallet.address) })}
              onClick={() => setRemoving(wallet)}
              className={cn(
                TOUCH_TARGET,
                'text-z-muted hover:bg-z-hover hover:text-z-down-text focus-visible:outline-z-primary inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] focus-visible:outline-2'
              )}
            >
              <Icons.trash size={16} />
            </button>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={t('removeConfirm.title')}
        description={
          <>
            <span className={cn(zText.mono, 'block break-all')}>{removing?.address}</span>
            <span className='mt-2 block'>{t('removeConfirm.body')}</span>
          </>
        }
        confirmLabel={t('remove')}
        pending={removeWallet.isPending}
        onConfirm={() => removing && void handleRemove(removing)}
      />
    </div>
  );
}
