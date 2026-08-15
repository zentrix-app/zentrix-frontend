'use client';

import React, { useState } from 'react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Icons } from '@/components/icons';
import { toast } from 'sonner';
import { useNotificationStore } from '@/features/notifications/utils/store';

interface LinkExchangeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function LinkExchangeModal({ isOpen, onClose }: LinkExchangeModalProps) {
  const [selectedExchange, setSelectedExchange] = useState<string>('');
  const [uuid, setUuid] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { addNotification } = useNotificationStore();

  const handleLinkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExchange || !uuid.trim()) return;

    setIsSubmitting(true);

    // Simulate API connection request
    setTimeout(() => {
      setIsSubmitting(false);
      onClose();

      const exchangeName =
        {
          binance: 'Binance',
          okx: 'OKX',
          bybit: 'Bybit',
          exness: 'Exness',
          hfm: 'HFM',
          vantage: 'Vantage',
          xm: 'XM Global'
        }[selectedExchange] || selectedExchange;

      // Show success toast
      toast.success(`Đã gửi yêu cầu liên kết sàn ${exchangeName} thành công!`);

      // Add system notification for a complete, realistic look
      addNotification({
        id: `link-${Date.now()}`,
        title: 'Yêu cầu liên kết sàn',
        body: `Hệ thống đang xác thực tài khoản ${uuid.trim()} trên sàn ${exchangeName}. Quá trình này có thể mất tới vài phút.`,
        createdAt: new Date().toISOString(),
        actions: [
          {
            id: 'view-exchange',
            label: 'Kiểm tra trạng thái',
            type: 'redirect',
            style: 'primary'
          }
        ]
      });

      // Reset form fields
      setSelectedExchange('');
      setUuid('');
    }, 1200);
  };

  return (
    <Modal
      title='Thêm liên kết sàn mới'
      description='Nhập thông tin tài khoản sàn giao dịch của bạn để đồng bộ danh tính và dữ liệu volume hoa hồng.'
      isOpen={isOpen}
      onClose={() => {
        onClose();
        setSelectedExchange('');
        setUuid('');
      }}
    >
      <form onSubmit={handleLinkSubmit} className='space-y-4 pt-2'>
        <div className='space-y-2'>
          <label
            htmlFor='exchange-select'
            className='text-xs font-bold text-muted-foreground uppercase tracking-wider block'
          >
            Sàn giao dịch
          </label>
          <Select value={selectedExchange} onValueChange={setSelectedExchange}>
            <SelectTrigger
              id='exchange-select'
              className='w-full h-10 border-border/60 rounded-xl bg-muted/15 dark:bg-muted/10 hover:bg-muted/20 transition-all text-sm animate-in fade-in duration-200'
            >
              <SelectValue placeholder='Chọn sàn muốn liên kết...' />
            </SelectTrigger>
            <SelectContent className='rounded-xl border border-border/60 bg-popover shadow-xl z-50'>
              <SelectItem value='binance' className='font-semibold rounded-lg cursor-pointer'>
                Binance (Sàn chính)
              </SelectItem>
              <SelectItem value='okx' className='font-semibold rounded-lg cursor-pointer'>
                OKX
              </SelectItem>
              <SelectItem value='bybit' className='font-semibold rounded-lg cursor-pointer'>
                Bybit
              </SelectItem>
              <SelectItem value='exness' className='font-semibold rounded-lg cursor-pointer'>
                Exness
              </SelectItem>
              <SelectItem value='hfm' className='font-semibold rounded-lg cursor-pointer'>
                HFM
              </SelectItem>
              <SelectItem value='vantage' className='font-semibold rounded-lg cursor-pointer'>
                Vantage
              </SelectItem>
              <SelectItem value='xm' className='font-semibold rounded-lg cursor-pointer'>
                XM Global
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className='space-y-2'>
          <label
            htmlFor='exchange-uuid'
            className='text-xs font-bold text-muted-foreground uppercase tracking-wider block'
          >
            Mã ID danh tính / UUID sàn
          </label>
          <Input
            id='exchange-uuid'
            type='text'
            placeholder='Ví dụ: UID889966, EX-9391...'
            value={uuid}
            onChange={(e) => setUuid(e.target.value)}
            className='h-10 border-border/60 rounded-xl bg-muted/15 dark:bg-muted/10 focus-visible:ring-primary/20 transition-all font-mono text-sm'
            required
          />
        </div>

        <div className='flex justify-end gap-3 pt-4 border-t border-border/10 mt-6'>
          <Button
            type='button'
            variant='ghost'
            onClick={() => {
              onClose();
              setSelectedExchange('');
              setUuid('');
            }}
            className='rounded-xl border border-border/40 hover:bg-muted font-bold transition-all'
          >
            Hủy
          </Button>
          <Button
            type='submit'
            disabled={isSubmitting || !selectedExchange || !uuid.trim()}
            className='rounded-xl bg-primary hover:bg-primary/90 font-bold transition-all shadow-sm px-5'
          >
            {isSubmitting ? (
              <>
                <Icons.spinner className='mr-2 h-4 w-4 animate-spin' />
                Đang liên kết...
              </>
            ) : (
              'Liên kết ngay'
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
