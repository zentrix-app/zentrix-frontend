'use client';

import type * as React from 'react';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { loadErrorReason } from '@/lib/services/load-error';
import { cn } from '@/lib/utils';
import { ZButton } from './primitives-buttons';

interface ZLoadErrorProps {
  error: unknown;
  onRetry: () => void;
  className?: string;
  // Shown above the message
  children?: React.ReactNode;
}

/** Why the content of a card could not be loaded, with a retry button. */
export function ZLoadError({ error, onRetry, className, children }: ZLoadErrorProps) {
  const t = useTranslations('common');
  return (
    <div
      role='alert'
      className={cn('flex flex-col items-center gap-3 py-10 text-center', className)}
    >
      {children}
      <span className='text-[13px]'>{t(`loadErrors.${loadErrorReason(error)}`)}</span>
      <ZButton size='sm' onClick={onRetry}>
        <Icons.refresh size={14} /> {t('retry')}
      </ZButton>
    </div>
  );
}
