'use client';

import type * as React from 'react';
import { useTranslations } from 'next-intl';

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle
} from '@/components/ui/dialog';
import { ZButton } from './primitives-buttons';

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: React.ReactNode;
  confirmLabel: string;
  pending: boolean;
  onConfirm: () => void;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  pending,
  onConfirm
}: ConfirmDialogProps) {
  const t = useTranslations('common');
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='bg-z-surface border-z-line2 shadow-z-pop gap-0 rounded-2xl p-0 sm:max-w-[420px] [&>button:last-child]:hidden'>
        <div className='flex flex-col gap-2 p-5'>
          <DialogTitle className='m-0 text-[16px] leading-[1.4] font-semibold'>{title}</DialogTitle>
          <DialogDescription className='text-z-text2 text-[13px]'>{description}</DialogDescription>
        </div>
        <div className='border-z-line flex justify-end gap-2 border-t px-5 py-4'>
          <DialogClose asChild>
            <ZButton disabled={pending}>{t('goBack')}</ZButton>
          </DialogClose>
          <ZButton variant='primary' disabled={pending} aria-busy={pending} onClick={onConfirm}>
            {confirmLabel}
          </ZButton>
        </div>
      </DialogContent>
    </Dialog>
  );
}
