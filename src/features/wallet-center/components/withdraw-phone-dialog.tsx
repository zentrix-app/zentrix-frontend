'use client';

import type * as React from 'react';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { Dialog, DialogContent, DialogPlacement, DialogTitle } from '@/components/ui/dialog';
import { useKeyboardFrame } from '@/hooks/use-keyboard-frame';
import { formatAmount } from '@/lib/format-number';
import { UNKNOWN_VALUE } from '../constants';

interface WithdrawPhoneDialogProps {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  receive: number | null;
  needsApproval: boolean;
  submit: React.ReactNode;
  children: React.ReactNode;
}

/** Full-screen form on phones; the submit button stays above the on-screen keyboard. */
export function WithdrawPhoneDialog({
  open,
  onOpenChange,
  receive,
  needsApproval,
  submit,
  children
}: WithdrawPhoneDialogProps) {
  const t = useTranslations('walletCenter.form');
  const keyboard = useKeyboardFrame();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        placement={DialogPlacement.RIGHT}
        aria-describedby={undefined}
        className='bg-z-surface border-l-0 transition-none'
        style={keyboard ? { ...keyboard, paddingBottom: 0 } : undefined}
      >
        <div className='border-z-line flex h-12 shrink-0 items-center border-b px-4 pr-14'>
          <DialogTitle className='text-[15px]'>{t('title')}</DialogTitle>
        </div>
        <div className='flex min-h-0 flex-1 flex-col gap-[18px] overflow-y-auto overscroll-contain p-4'>
          {children}
        </div>
        <div className='border-z-line flex shrink-0 flex-col gap-2 border-t px-4 py-3'>
          {/* The keyboard can cover the summary and the approval note, so repeat them in short */}
          {keyboard && (
            <>
              <div className='flex items-center justify-between gap-3 text-[13px]'>
                <span className='text-z-muted'>{t('summaryReceive')}</span>
                <span className='num font-bold'>
                  {receive === null
                    ? UNKNOWN_VALUE
                    : t('summaryValue', { amount: formatAmount(receive) })}
                </span>
              </div>
              {needsApproval && (
                <div className='text-z-text2 flex items-center gap-1.5 text-[12px]'>
                  <Icons.zInfo size={14} className='text-z-warn shrink-0' />
                  <span>{t('approvalShort')}</span>
                </div>
              )}
            </>
          )}
          {submit}
        </div>
      </DialogContent>
    </Dialog>
  );
}
