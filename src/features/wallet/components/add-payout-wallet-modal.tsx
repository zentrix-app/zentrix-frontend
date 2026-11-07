'use client';

import * as React from 'react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useCreatePayoutWallet } from '../api/queries';
import { payoutWalletSchema } from '../schemas';
import { toast } from 'sonner';

interface AddPayoutWalletModalProps {
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function AddPayoutWalletModal({
  trigger,
  open: controlledOpen,
  onOpenChange: setControlledOpen
}: AddPayoutWalletModalProps) {
  const [internalOpen, setInternalOpen] = React.useState(false);
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setIsOpen = setControlledOpen || setInternalOpen;

  const [address, setAddress] = React.useState('');
  const [isDefault, setIsDefault] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const createWallet = useCreatePayoutWallet();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const validation = payoutWalletSchema.safeParse({ address, isDefault });
    if (!validation.success) {
      setError(validation.error.issues[0]?.message || 'Dữ liệu không hợp lệ');
      return;
    }

    try {
      await createWallet.mutateAsync({
        chainType: 'EVM',
        address: validation.data.address,
        isDefault: validation.data.isDefault
      });
      toast.success('Đã thêm ví rút EVM thành công!');
      setAddress('');
      setIsDefault(false);
      setIsOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể lưu ví';
      toast.error(msg);
      setError(msg);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      {trigger ? (
        <DialogTrigger asChild>{trigger}</DialogTrigger>
      ) : (
        <DialogTrigger asChild>
          <Button variant='outline' size='sm' className='gap-2'>
            <Icons.add className='h-4 w-4' />
            Thêm Ví Mới
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className='sm:max-w-[440px]'>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Thêm Ví Nhận Tiền EVM</DialogTitle>
            <DialogDescription>
              Hệ thống hỗ trợ mạng lưới EVM (Ethereum, BSC, Arbitrum, Polygon). Vui lòng kiểm tra kỹ
              địa chỉ trước khi lưu.
            </DialogDescription>
          </DialogHeader>

          <div className='grid gap-4 py-4'>
            <div className='grid gap-2'>
              <Label htmlFor='evm-address'>Địa chỉ ví (0x...)</Label>
              <Input
                id='evm-address'
                placeholder='0x71C8F69c6B1512AFEF75583b28A3bAF8a9D68971'
                value={address}
                onChange={(e) => {
                  setAddress(e.target.value);
                  if (error) setError(null);
                }}
                disabled={createWallet.isPending}
                className={error ? 'border-destructive focus-visible:ring-destructive' : ''}
              />
              {error && <p className='text-xs text-destructive'>{error}</p>}
            </div>

            <div className='flex items-center justify-between rounded-lg border p-3'>
              <div className='space-y-0.5'>
                <Label htmlFor='is-default' className='text-sm font-medium'>
                  Đặt làm ví mặc định
                </Label>
                <p className='text-xs text-muted-foreground'>
                  Lệnh rút tiền mới sẽ tự động chuyển về địa chỉ ví này.
                </p>
              </div>
              <Switch
                id='is-default'
                checked={isDefault}
                onCheckedChange={setIsDefault}
                disabled={createWallet.isPending}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type='button'
              variant='ghost'
              onClick={() => setIsOpen(false)}
              disabled={createWallet.isPending}
            >
              Hủy
            </Button>
            <Button type='submit' disabled={createWallet.isPending} className='gap-2'>
              {createWallet.isPending ? (
                <>
                  <Icons.spinner className='h-4 w-4 animate-spin' />
                  Đang lưu...
                </>
              ) : (
                <>
                  <Icons.check className='h-4 w-4' />
                  Lưu Ví
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
