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
import { useCreateWithdrawal, usePayoutWallets } from '../api/queries';
import { toast } from 'sonner';

interface WithdrawalModalProps {
  availableBalance: number;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function WithdrawalModal({
  availableBalance,
  trigger,
  open: controlledOpen,
  onOpenChange: setControlledOpen
}: WithdrawalModalProps) {
  const [internalOpen, setInternalOpen] = React.useState(false);
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setIsOpen = setControlledOpen || setInternalOpen;

  const { data: wallets = [] } = usePayoutWallets();
  const createWithdrawal = useCreateWithdrawal();

  const defaultWallet = wallets.find((w) => w.isDefault) || wallets[0];
  const [selectedWalletId, setSelectedWalletId] = React.useState<string>('');
  const [amountStr, setAmountStr] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (defaultWallet && !selectedWalletId) {
      setSelectedWalletId(defaultWallet.id);
    }
  }, [defaultWallet, selectedWalletId]);

  const amountNum = parseFloat(amountStr) || 0;
  const fee = 0;
  const netAmount = Math.max(0, amountNum - fee);

  const handleSetPercent = (pct: number) => {
    const calculated = (availableBalance * pct) / 100;
    setAmountStr(calculated.toFixed(2));
    if (error) setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedWalletId) {
      setError('Vui lòng chọn hoặc thêm ví nhận tiền trước khi rút');
      return;
    }

    if (isNaN(amountNum) || amountNum < 10) {
      setError('Số tiền rút tối thiểu là $10.00');
      return;
    }

    if (amountNum > availableBalance) {
      setError(`Số tiền vượt quá số dư khả dụng ($${availableBalance.toLocaleString()})`);
      return;
    }

    try {
      await createWithdrawal.mutateAsync({
        amount: amountNum,
        payoutWalletId: selectedWalletId
      });
      toast.success(`Đã tạo lệnh rút $${amountNum.toLocaleString()} thành công!`);
      setAmountStr('');
      setIsOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi khi tạo lệnh rút tiền';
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
          <Button className='gap-2'>
            <Icons.wallet className='h-4 w-4' />
            Tạo Lệnh Rút Tiền
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className='sm:max-w-[480px]'>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Yêu Cầu Rút Tiền Hoa Hồng</DialogTitle>
            <DialogDescription>
              Giải ngân trực tiếp vào ví EVM thông qua hợp đồng thanh khoản. Thời gian xử lý khối từ
              1 - 3 phút.
            </DialogDescription>
          </DialogHeader>

          <div className='grid gap-4 py-4'>
            {/* Balance info */}
            <div className='flex items-center justify-between rounded-lg bg-muted/50 p-3'>
              <span className='text-sm text-muted-foreground'>Số dư khả dụng:</span>
              <span className='font-mono text-base font-semibold text-emerald-500'>
                ${availableBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </div>

            {/* Select wallet */}
            <div className='grid gap-2'>
              <Label htmlFor='wallet-select'>Ví nhận tiền</Label>
              {wallets.length === 0 ? (
                <div className='rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-xs text-destructive'>
                  Chưa có ví EVM nào được cài đặt. Vui lòng thêm ví trước khi rút tiền.
                </div>
              ) : (
                <select
                  id='wallet-select'
                  value={selectedWalletId}
                  onChange={(e) => setSelectedWalletId(e.target.value)}
                  className='flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 font-mono text-xs shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring'
                  disabled={createWithdrawal.isPending}
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id} className='bg-background text-foreground'>
                      {w.address} {w.isDefault ? '(Mặc định)' : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Amount Input */}
            <div className='grid gap-2'>
              <div className='flex items-center justify-between'>
                <Label htmlFor='withdraw-amount'>Số tiền rút (USD)</Label>
                <div className='flex gap-1'>
                  {[25, 50, 100].map((pct) => (
                    <Button
                      key={pct}
                      type='button'
                      variant='outline'
                      size='sm'
                      className='h-6 px-2 text-[10px]'
                      onClick={() => handleSetPercent(pct)}
                    >
                      {pct === 100 ? 'Tối đa' : `${pct}%`}
                    </Button>
                  ))}
                </div>
              </div>
              <Input
                id='withdraw-amount'
                type='number'
                step='any'
                placeholder='Tối thiểu 10.00'
                value={amountStr}
                onChange={(e) => {
                  setAmountStr(e.target.value);
                  if (error) setError(null);
                }}
                disabled={createWithdrawal.isPending}
                className={error ? 'border-destructive focus-visible:ring-destructive' : ''}
              />
              {error && <p className='text-xs text-destructive'>{error}</p>}
            </div>

            {/* Breakdown card */}
            <div className='space-y-1.5 rounded-lg border p-3 text-xs'>
              <div className='flex justify-between text-muted-foreground'>
                <span>Phí mạng lưới / Gas:</span>
                <span>$0.00 (Miễn phí)</span>
              </div>
              <div className='flex justify-between font-medium'>
                <span>Thực nhận (Net):</span>
                <span className='font-mono text-sm text-foreground'>
                  ${netAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              type='button'
              variant='ghost'
              onClick={() => setIsOpen(false)}
              disabled={createWithdrawal.isPending}
            >
              Hủy
            </Button>
            <Button
              type='submit'
              disabled={createWithdrawal.isPending || wallets.length === 0}
              className='gap-2'
            >
              {createWithdrawal.isPending ? (
                <>
                  <Icons.spinner className='h-4 w-4 animate-spin' />
                  Đang gửi lệnh...
                </>
              ) : (
                <>
                  <Icons.check className='h-4 w-4' />
                  Xác Nhận Rút
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
