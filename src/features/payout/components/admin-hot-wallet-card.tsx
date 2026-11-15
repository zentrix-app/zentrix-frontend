'use client';

import * as React from 'react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAppUser } from '@/lib/auth';
import { useHotWalletBalance, useRetryPayout } from '../api/queries';
import { toast } from 'sonner';

interface AdminHotWalletCardProps {
  failedWithdrawals?: Array<{
    id: string;
    amount: number;
    payoutAddress?: string;
  }>;
  forceVisible?: boolean;
}

export function AdminHotWalletCard({
  failedWithdrawals = [],
  forceVisible = false
}: AdminHotWalletCardProps) {
  const { user } = useAppUser();

  // RBAC Guard: F0 / Master / Admin can see the Hot Wallet monitor
  const isAuthorized = forceVisible || user?.tier === 'F0';
  const { data: hotWallet, isLoading, refetch } = useHotWalletBalance(isAuthorized);
  const retryPayout = useRetryPayout();

  if (!isAuthorized) {
    return null;
  }

  const handleRetry = async (withdrawalId: string) => {
    try {
      await retryPayout.mutateAsync(withdrawalId);
      toast.success(`Đã xếp hàng phát sóng lại cho lệnh ${withdrawalId}!`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi khi phát sóng lại';
      toast.error(msg);
    }
  };

  const handleCopy = (address: string) => {
    navigator.clipboard.writeText(address);
    toast.success('Đã sao chép địa chỉ ví nóng!');
  };

  return (
    <Card className='bg-card/40 border border-primary/20 shadow-xl backdrop-blur-md rounded-2xl relative overflow-hidden'>
      <div className='absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2' />

      <CardHeader className='pb-3 border-b border-border/20'>
        <div className='flex items-center justify-between'>
          <div className='flex items-center gap-3'>
            <div className='size-10 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center text-primary shrink-0'>
              <Icons.coin className='size-5' />
            </div>
            <div>
              <CardTitle className='text-sm font-black text-foreground flex items-center gap-2'>
                Ví Nóng Thanh Khoản (Hot Wallet)
                <span className='px-2 py-0.5 rounded bg-primary/20 text-primary text-[10px] font-mono font-bold uppercase'>
                  Admin / F0
                </span>
              </CardTitle>
              <CardDescription className='text-xs text-muted-foreground'>
                Giám sát quỹ thanh khoản EVM tự động và xử lý lệnh lỗi.
              </CardDescription>
            </div>
          </div>

          <Button
            variant='ghost'
            size='sm'
            onClick={() => refetch()}
            disabled={isLoading}
            className='h-8 px-2.5 text-xs gap-1.5 text-muted-foreground hover:text-foreground'
          >
            <Icons.refresh className={`size-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            Làm mới
          </Button>
        </div>
      </CardHeader>

      <CardContent className='p-4 space-y-4'>
        {/* Hot wallet balance & address stats */}
        <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
          <div className='p-3 rounded-xl bg-muted/20 border border-border/30 space-y-1'>
            <span className='text-[10px] font-black uppercase text-muted-foreground tracking-wider block'>
              Số Dư Quỹ Giải Ngân
            </span>
            <div className='font-mono text-lg font-black text-primary'>
              {isLoading
                ? 'Đang tải...'
                : `$${(hotWallet?.balance ?? 0).toLocaleString()} ${hotWallet?.currency ?? 'USDT'}`}
            </div>
          </div>

          <div className='p-3 rounded-xl bg-muted/20 border border-border/30 space-y-1'>
            <span className='text-[10px] font-black uppercase text-muted-foreground tracking-wider block'>
              Địa Chỉ EVM Hot-Wallet
            </span>
            <div className='flex items-center justify-between font-mono text-xs font-bold text-foreground'>
              <span>
                {hotWallet?.address
                  ? `${hotWallet.address.slice(0, 10)}...${hotWallet.address.slice(-6)}`
                  : 'Chưa cấu hình'}
              </span>
              {hotWallet?.address && (
                <button
                  type='button'
                  onClick={() => handleCopy(hotWallet.address)}
                  className='p-1 text-muted-foreground hover:text-foreground'
                >
                  <Icons.copy className='size-3.5' />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Failed payouts list with retry buttons */}
        {failedWithdrawals.length > 0 && (
          <div className='space-y-2 pt-2 border-t border-border/20'>
            <div className='flex items-center gap-1.5 text-destructive text-xs font-bold uppercase'>
              <Icons.warning className='size-3.5' />
              Lệnh Rút Cần Can Thiệp ({failedWithdrawals.length})
            </div>
            <div className='space-y-1.5'>
              {failedWithdrawals.map((item) => (
                <div
                  key={item.id}
                  className='flex items-center justify-between p-2.5 rounded-lg bg-destructive/10 border border-destructive/20 text-xs'
                >
                  <div className='space-y-0.5'>
                    <span className='font-mono font-bold'>{item.id}</span>
                    <span className='text-muted-foreground ml-2'>
                      ${item.amount.toLocaleString()}
                    </span>
                  </div>
                  <Button
                    size='sm'
                    variant='outline'
                    onClick={() => handleRetry(item.id)}
                    disabled={retryPayout.isPending}
                    className='h-7 text-xs border-destructive/40 hover:bg-destructive/20 gap-1'
                  >
                    {retryPayout.isPending ? (
                      <Icons.spinner className='size-3 animate-spin' />
                    ) : (
                      <Icons.refresh className='size-3' />
                    )}
                    Thử Lại
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
