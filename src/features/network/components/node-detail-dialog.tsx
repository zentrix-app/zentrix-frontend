'use client';

import * as React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface NodeDetailDialogProps {
  title: string;
  open: boolean;
  onClose: () => void;
  // A detail card; its own frame is dropped inside the dialog
  children: React.ReactNode;
}

/** Shows the picked node's detail card on screens where the grid has one column. */
export function NodeDetailDialog({ title, open, onClose, children }: NodeDetailDialogProps) {
  const openerRef = React.useRef<Element | null>(null);

  // Focus the dialog itself: focusing the rate input would raise the phone keyboard
  function handleOpenFocus(e: Event): void {
    openerRef.current = document.activeElement;
    e.preventDefault();
    if (e.currentTarget instanceof HTMLElement) e.currentTarget.focus();
  }

  // Without a DialogTrigger, Radix has no element to return focus to
  function handleCloseFocus(e: Event): void {
    e.preventDefault();
    if (openerRef.current instanceof HTMLElement) openerRef.current.focus({ preventScroll: true });
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        onOpenAutoFocus={handleOpenFocus}
        onCloseAutoFocus={handleCloseFocus}
        className='bg-z-surface border-z-line2 gap-0 p-0 outline-none [&>section]:rounded-none [&>section]:border-0 [&>section]:shadow-none'
      >
        <DialogHeader className='px-6 pt-5 pr-12 text-left max-[700px]:px-4'>
          <DialogTitle className='text-[15px]'>{title}</DialogTitle>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
