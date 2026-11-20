'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { useIsPwa, usePwaUpdate } from '@/lib/pwa-update';
import { cn } from '@/lib/utils';

interface PwaUpdateButtonProps {
  className?: string;
  variant?: 'default' | 'outline' | 'ghost' | 'secondary';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  showLabel?: boolean;
  /**
   * When true, shows a manual check button even when no update is waiting.
   * When false (default), returns null if no update is available so it stays hidden.
   */
  alwaysShow?: boolean;
  /**
   * Optional override for PWA mode detection (useful for testing or custom environments).
   */
  isPwaMode?: boolean;
}

export function PwaUpdateButton({
  className,
  variant = 'outline',
  size = 'sm',
  showLabel = true,
  alwaysShow = false,
  isPwaMode: propIsPwa
}: PwaUpdateButtonProps) {
  const detectedPwa = useIsPwa();
  const isPwaMode = propIsPwa ?? detectedPwa;
  const { isUpdateAvailable, isChecking, checkUpdate, applyUpdate } = usePwaUpdate();

  // ONLY render when running as an installed PWA (Standalone mode)
  // On regular web browsers, users reload via browser and do not have/need PWA update buttons
  if (!isPwaMode) {
    return null;
  }

  if (isUpdateAvailable) {
    return (
      <Button
        variant='default'
        size={size}
        onClick={() => applyUpdate()}
        className={cn(
          'relative gap-1.5 font-bold text-xs bg-primary text-primary-foreground hover:bg-primary/90 shadow-md shadow-primary/20 animate-pulse transition-all',
          className
        )}
        title='Đã có bản cập nhật mới! Nhấn để cập nhật hoặc bấm Ctrl+Shift+U'
      >
        <span className='absolute -top-1 -right-1 flex h-2.5 w-2.5'>
          <span className='animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75' />
          <span className='relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500' />
        </span>
        <Icons.refresh className='size-3.5' />
        {showLabel && <span>Cập nhật ngay</span>}
      </Button>
    );
  }

  // If no update is available and not forced to show -> disappear completely (keeps Header clean)
  if (!alwaysShow) {
    return null;
  }

  return (
    <Button
      variant={variant}
      size={size}
      disabled={isChecking}
      onClick={() => void checkUpdate(true)}
      className={cn(
        'gap-1.5 font-medium text-xs border-z-line hover:border-z-line2 text-z-muted hover:text-z-fg transition-colors',
        className
      )}
      title='Kiểm tra bản cập nhật mới (Ctrl+Shift+U)'
    >
      <Icons.refresh className={cn('size-3.5', isChecking && 'animate-spin text-primary')} />
      {showLabel && (
        <span className='hidden sm:inline'>{isChecking ? 'Đang kiểm tra…' : 'Cập nhật'}</span>
      )}
    </Button>
  );
}
