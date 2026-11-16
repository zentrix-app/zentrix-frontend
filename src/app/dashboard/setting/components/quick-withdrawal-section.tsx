'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { useCreateWithdrawal } from '@/features/wallet/api/queries';
import type { PayoutWalletDto } from '@/features/wallet/api/types';
import { formatCurrency } from '@/lib/utils';

interface QuickWithdrawalSectionProps {
  availableBalance: number;
  pendingBalance: number;
  defaultWallet?: PayoutWalletDto;
  onOpenDetailModal: () => void;
  onOpenAddWalletModal: () => void;
}

export function QuickWithdrawalSection({
  availableBalance,
  pendingBalance,
  defaultWallet,
  onOpenDetailModal,
  onOpenAddWalletModal
}: QuickWithdrawalSectionProps) {
  const t = useTranslations('settings.quickWithdrawal');
  const tStatus = useTranslations('wallet.status');
  const tCommon = useTranslations('common');

  const [withdrawInput, setWithdrawInput] = React.useState('');
  const createWithdrawal = useCreateWithdrawal();

  const handleWithdrawMax = () => {
    setWithdrawInput(availableBalance.toFixed(2));
  };

  const handleWithdrawSubmit = async () => {
    const amount = parseFloat(withdrawInput);
    if (isNaN(amount) || amount <= 0) {
      toast.error(t('invalidAmountToast'));
      return;
    }
    if (amount < 10) {
      toast.error(t('minAmountToast'));
      return;
    }
    if (amount > availableBalance) {
      toast.error(t('insufficientToast'));
      return;
    }
    if (!defaultWallet) {
      toast.error(t('noWalletToast'));
      onOpenAddWalletModal();
      return;
    }

    try {
      await createWithdrawal.mutateAsync({
        amount,
        payoutWalletId: defaultWallet.id
      });
      setWithdrawInput('');
      toast.success(t('successToast', { amount: amount.toLocaleString() }));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tCommon('error');
      toast.error(msg);
    }
  };

  return (
    <div className='space-y-6 pt-5'>
      <div className='flex items-center justify-between'>
        <div className='flex items-center gap-2 text-amber-400'>
          <Icons.coin className='size-4.5' />
          <span className='text-xs font-black uppercase tracking-wider'>{t('title')}</span>
        </div>
        <Button
          variant='ghost'
          size='sm'
          onClick={onOpenDetailModal}
          className='text-xs font-bold text-muted-foreground hover:text-foreground h-7'
        >
          {t('openModal')}
        </Button>
      </div>

      {/* Balance Display Block */}
      <div className='grid grid-cols-2 gap-2 sm:gap-2.5'>
        {/* Box 1: Chờ duyệt */}
        <div className='bg-amber-500/[0.04] border border-amber-500/25 hover:border-amber-500/40 hover:bg-amber-500/[0.07] p-3 rounded-2xl text-center space-y-1 relative overflow-hidden transition-all duration-200 flex flex-col justify-center shadow-lg shadow-amber-500/[0.02] group/box2'>
          <span className='text-[10px] font-black uppercase text-amber-400 tracking-widest block leading-none transition-colors group-hover/box2:text-amber-300'>
            {tStatus('pending')}
          </span>
          <h3
            className='text-sm sm:text-base font-black font-mono text-amber-300 leading-none truncate select-text mt-1 transition-colors group-hover/box2:text-amber-200'
            title={formatCurrency(pendingBalance, { maximumFractionDigits: 2 })}
          >
            {formatCurrency(pendingBalance, { maximumFractionDigits: 2 })}
          </h3>
          <div className='absolute -bottom-6 -right-6 w-12 h-12 bg-amber-500/10 rounded-full blur-xl pointer-events-none transition-all group-hover/box2:bg-amber-500/20' />
        </div>

        {/* Box 2: Có thể rút */}
        <div className='bg-emerald-500/[0.04] border border-emerald-500/25 hover:border-emerald-500/40 hover:bg-emerald-500/[0.07] p-3 rounded-2xl text-center space-y-1 relative overflow-hidden transition-all duration-200 flex flex-col justify-center shadow-lg shadow-emerald-500/[0.02] group/box1'>
          <span className='text-[10px] font-black uppercase text-emerald-400 tracking-widest block leading-none transition-colors group-hover/box1:text-emerald-300'>
            {t('withdrawable')}
          </span>
          <h3
            className='text-sm sm:text-base font-black font-mono text-emerald-300 leading-none truncate select-text mt-1 transition-colors group-hover/box1:text-emerald-200'
            title={formatCurrency(availableBalance, { maximumFractionDigits: 2 })}
          >
            {formatCurrency(availableBalance, { maximumFractionDigits: 2 })}
          </h3>
          <div className='absolute -bottom-6 -right-6 w-12 h-12 bg-emerald-500/10 rounded-full blur-xl pointer-events-none transition-all group-hover/box1:bg-emerald-500/20' />
        </div>
      </div>

      {/* Input Field */}
      <div className='space-y-3'>
        <label
          htmlFor='withdraw-amount-input'
          className='text-xs font-black text-muted-foreground/80 uppercase tracking-widest leading-none block'
        >
          {t('amountLabel')}
        </label>
        <div className='relative flex items-center'>
          <input
            id='withdraw-amount-input'
            type='number'
            value={withdrawInput}
            onChange={(e) => setWithdrawInput(e.target.value)}
            className='w-full bg-muted/15 border border-border/50 rounded-2xl pl-4 pr-20 py-3.5 text-lg sm:text-xl font-mono font-black text-foreground focus:outline-none focus:ring-2 focus:ring-amber-400/10 focus:border-amber-400 transition-all leading-none placeholder:text-muted-foreground/30'
            placeholder={t('amountPlaceholder')}
            min={0}
          />
          <button
            onClick={handleWithdrawMax}
            className='absolute right-3 bg-muted border border-border/60 hover:bg-muted/80 text-muted-foreground hover:text-foreground text-xs font-black px-2.5 py-1.5 rounded-lg transition-all font-mono leading-none shadow-sm'
          >
            MAX
          </button>
        </div>
      </div>

      {/* Submit withdrawal action button */}
      <Button
        onClick={handleWithdrawSubmit}
        disabled={createWithdrawal.isPending}
        className='w-full h-11 rounded-xl bg-amber-400 hover:bg-amber-500 active:bg-amber-600 text-black font-black text-sm gap-1.5 shadow-md shadow-amber-400/10 transition-all'
      >
        {createWithdrawal.isPending ? (
          <Icons.spinner className='size-4 animate-spin' />
        ) : (
          <Icons.coin className='size-4' />
        )}
        {createWithdrawal.isPending ? t('submitting') : t('requestBtn')}
      </Button>
    </div>
  );
}
