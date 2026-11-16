'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import { PayoutStatus } from '../api/types';

interface PayoutStatusBadgeProps {
  status: PayoutStatus;
  className?: string;
  showIcon?: boolean;
}

export function PayoutStatusBadge({ status, className, showIcon = true }: PayoutStatusBadgeProps) {
  const t = useTranslations('wallet.status');

  switch (status) {
    case 'CONFIRMED':
      return (
        <span
          className={cn(
            'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-black uppercase tracking-wider shadow-sm leading-none shrink-0',
            className
          )}
        >
          {showIcon && <Icons.shieldCheck className='size-3.5 shrink-0' />}
          {t('success')}
        </span>
      );

    case 'BROADCAST':
      return (
        <span
          className={cn(
            'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-black uppercase tracking-wider shadow-sm animate-pulse leading-none shrink-0',
            className
          )}
        >
          {showIcon && <Icons.clock className='size-3.5 shrink-0' />}
          {t('confirming')}
        </span>
      );

    case 'FAILED':
      return (
        <span
          className={cn(
            'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs font-black uppercase tracking-wider shadow-sm leading-none shrink-0',
            className
          )}
        >
          {showIcon && <Icons.alertCircle className='size-3.5 shrink-0' />}
          {t('failed')}
        </span>
      );

    case 'REQUESTED':
    default:
      return (
        <span
          className={cn(
            'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-black uppercase tracking-wider shadow-sm leading-none shrink-0',
            className
          )}
        >
          {showIcon && <Icons.clock className='size-3.5 shrink-0' />}
          {t('pending')}
        </span>
      );
  }
}
