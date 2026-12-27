'use client';

import * as React from 'react';
import { Toaster as Sonner, type ToasterProps } from 'sonner';
import { Icons } from '@/components/icons';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';

// Installed on iOS, the page also fills the area behind the status bar and the notch
const SAFE_OFFSET = { top: 'calc(1rem + env(safe-area-inset-top))' };

// Sonner's own stylesheet beats Tailwind's layers, so its colors are set through its variables
const TOASTER_STYLE = {
  '--normal-bg': 'var(--z-surface)',
  '--normal-bg-hover': 'var(--z-surface2)',
  '--normal-border': 'var(--z-line)',
  '--normal-border-hover': 'var(--z-line2)',
  '--normal-text': 'var(--z-fg)'
} as React.CSSProperties;

const Toaster = ({ ...props }: ToasterProps) => {
  const isMobile = useIsMobile();

  return (
    <Sonner
      theme='dark'
      className='toaster group'
      style={TOASTER_STYLE}
      richColors={false}
      closeButton
      position={isMobile ? 'top-center' : 'bottom-right'}
      offset={SAFE_OFFSET}
      mobileOffset={SAFE_OFFSET}
      icons={{
        success: (
          <Icons.circleCheck size={18} className='text-z-primary shrink-0' strokeWidth={2.2} />
        ),
        error: <Icons.alertCircle size={18} className='text-z-down shrink-0' strokeWidth={2.2} />,
        warning: <Icons.warning size={18} className='text-z-warn shrink-0' strokeWidth={2.2} />,
        info: <Icons.info size={18} className='text-z-info shrink-0' strokeWidth={2.2} />,
        loading: <Icons.spinner size={18} className='text-z-primary animate-spin shrink-0' />,
        close: <Icons.close size={14} className='shrink-0' strokeWidth={2.2} />
      }}
      toastOptions={{
        classNames: {
          toast: cn(
            'group toast font-sans select-none',
            'rounded-2xl! shadow-z-pop!',
            'px-4 py-3.5 gap-3 transition-all duration-300'
          ),
          title: 'text-[13px] font-semibold text-z-fg leading-tight',
          description: 'text-[12px] text-z-muted leading-relaxed mt-0.5',
          actionButton: cn(
            'bg-z-primary text-z-on-primary font-semibold text-[11px]',
            'px-2.5 py-1 rounded-lg hover:opacity-90 transition-opacity'
          ),
          cancelButton: cn(
            'bg-z-surface2 text-z-muted hover:text-z-fg text-[11px]',
            'px-2.5 py-1 rounded-lg transition-colors'
          ),
          closeButton: cn(
            'border-z-line bg-z-surface text-z-muted',
            'hover:text-z-fg hover:bg-z-surface2 transition-colors'
          ),
          success: 'border-l-[3px]! border-l-z-primary!',
          error: 'border-l-[3px]! border-l-z-down!',
          warning: 'border-l-[3px]! border-l-z-warn!',
          info: 'border-l-[3px]! border-l-z-info!'
        }
      }}
      {...props}
    />
  );
};

export { Toaster };
export { toast } from 'sonner';
export { appToast } from '@/lib/toast';
