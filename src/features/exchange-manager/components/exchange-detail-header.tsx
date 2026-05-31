'use client';

import React from 'react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';

interface ExchangeDetailHeaderProps {
  onBack: () => void;
  tier: string;
}

export function ExchangeDetailHeader({ onBack, tier }: ExchangeDetailHeaderProps) {
  return (
    <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-4'>
      <Button
        variant='ghost'
        onClick={onBack}
        className='w-fit h-10 px-4 font-bold rounded-xl flex items-center gap-2 hover:bg-muted/40 transition-all active:scale-95 text-muted-foreground hover:text-foreground shrink-0'
      >
        <Icons.chevronLeft className='size-5' />
        Quay lại danh sách sàn
      </Button>

      <div className='flex items-center gap-3 bg-muted/20 border border-border/50 py-1.5 px-4 rounded-xl text-xs font-bold text-muted-foreground'>
        <span>ĐẠI LÝ ĐANG ĐĂNG NHẬP: </span>
        <span className='text-primary font-black uppercase tracking-wider'>{tier}</span>
      </div>
    </div>
  );
}
