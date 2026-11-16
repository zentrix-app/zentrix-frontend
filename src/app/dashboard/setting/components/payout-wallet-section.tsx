'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { useCreatePayoutWallet } from '@/features/wallet/api/queries';
import type { PayoutWalletDto } from '@/features/wallet/api/types';
import { EVM_ADDRESS_REGEX } from '@/features/wallet/schemas';

interface PayoutWalletSectionProps {
  wallets: PayoutWalletDto[];
  defaultWallet?: PayoutWalletDto;
}

export function PayoutWalletSection({ wallets, defaultWallet }: PayoutWalletSectionProps) {
  const t = useTranslations('settings.payoutWallet');
  const [walletAddress, setWalletAddress] = React.useState('');
  const createPayoutWallet = useCreatePayoutWallet();

  React.useEffect(() => {
    if (defaultWallet && !walletAddress) {
      setWalletAddress(defaultWallet.address);
    }
  }, [defaultWallet, walletAddress]);

  const handleSaveWallet = async () => {
    const trimmed = walletAddress.trim();
    if (!trimmed) {
      toast.error(t('emptyToast'));
      return;
    }
    if (!EVM_ADDRESS_REGEX.test(trimmed)) {
      toast.error(t('formatToast'));
      return;
    }

    try {
      await createPayoutWallet.mutateAsync({
        chainType: 'EVM',
        address: trimmed,
        isDefault: true
      });
      toast.success(t('savedToast'));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t('saveError');
      toast.error(msg);
    }
  };

  return (
    <div className='space-y-2.5 pb-5 border-b border-border/10'>
      <div className='flex items-center justify-between'>
        <div className='flex items-center gap-2 text-emerald-400'>
          <Icons.wallet className='size-4.5' />
          <span className='text-xs font-black uppercase tracking-wider'>{t('title')}</span>
        </div>
        {wallets.length > 1 && (
          <span className='text-xs text-muted-foreground'>
            {t('savedWallets', { count: wallets.length })}
          </span>
        )}
      </div>
      <div className='flex items-stretch gap-2.5'>
        <input
          type='text'
          value={walletAddress}
          onChange={(e) => setWalletAddress(e.target.value)}
          className='flex-1 bg-muted/20 border border-border/50 rounded-xl px-3.5 py-2.5 text-sm font-mono font-bold text-foreground focus:outline-none focus:ring-1 focus:ring-emerald-500/40 focus:border-emerald-500/40 transition-all leading-none'
          placeholder={t('placeholder')}
        />
        <Button
          onClick={handleSaveWallet}
          disabled={createPayoutWallet.isPending}
          className='h-11 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-black font-black text-sm gap-1.5 shrink-0 transition-all leading-none shadow-md shadow-emerald-500/10'
        >
          {createPayoutWallet.isPending ? (
            <Icons.spinner className='size-4 animate-spin' />
          ) : (
            <Icons.deviceFloppy className='size-4' />
          )}
          <span>{createPayoutWallet.isPending ? t('saving') : t('save')}</span>
        </Button>
      </div>
    </div>
  );
}
