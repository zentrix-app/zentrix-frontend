'use client';

import * as React from 'react';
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
      toast.error('Địa chỉ ví không được để trống!');
      return;
    }
    if (!EVM_ADDRESS_REGEX.test(trimmed)) {
      toast.error('Địa chỉ ví EVM không đúng định dạng (0x...)!');
      return;
    }

    try {
      await createPayoutWallet.mutateAsync({
        chainType: 'EVM',
        address: trimmed,
        isDefault: true
      });
      toast.success('Đã lưu địa chỉ ví EVM nhận doanh khấu thành công!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể lưu ví';
      toast.error(msg);
    }
  };

  return (
    <div className='space-y-2.5 pb-5 border-b border-border/10'>
      <div className='flex items-center justify-between'>
        <div className='flex items-center gap-2 text-emerald-400'>
          <Icons.wallet className='size-4.5' />
          <span className='text-xs font-black uppercase tracking-wider'>
            Địa Chỉ Ví Nhận (Mặc định)
          </span>
        </div>
        {wallets.length > 1 && (
          <span className='text-xs text-muted-foreground'>{wallets.length} ví đã lưu</span>
        )}
      </div>
      <div className='flex items-stretch gap-2.5'>
        <input
          type='text'
          value={walletAddress}
          onChange={(e) => setWalletAddress(e.target.value)}
          className='flex-1 bg-muted/20 border border-border/50 rounded-xl px-3.5 py-2.5 text-sm font-mono font-bold text-foreground focus:outline-none focus:ring-1 focus:ring-emerald-500/40 focus:border-emerald-500/40 transition-all leading-none'
          placeholder='0x...'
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
          <span>Lưu ví</span>
        </Button>
      </div>
    </div>
  );
}
