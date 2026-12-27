import type * as React from 'react';
import { ZNote } from '@/components/zentrix/primitives';
import { Icons } from '@/components/icons';

interface DealPreviewProps {
  title: string;
  // ShareRow lines
  children: React.ReactNode;
}

/** Box with what each side gets of one example payment, before and after the change. */
export function DealPreview({ title, children }: DealPreviewProps) {
  return (
    <div className='border-z-line overflow-hidden rounded-[14px] border'>
      <div className='bg-z-sunken text-z-muted px-3.5 py-2.5 text-[11px]'>{title}</div>
      {children}
    </div>
  );
}

/** Something about the deal that costs somebody money. */
export function DealWarning({ children }: { children: string }) {
  return (
    <ZNote role='note' className='border-z-warn bg-z-warn-soft'>
      <Icons.warning size={14} className='text-z-warn-text mt-0.5 shrink-0' />
      <span>{children}</span>
    </ZNote>
  );
}
