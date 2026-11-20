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

interface StatusConfig {
  style: string;
  icon: React.ComponentType<{ className?: string }>;
  labelKey: 'success' | 'confirming' | 'failed' | 'pending';
}

const STATUS_CONFIG_MAP: Record<PayoutStatus, StatusConfig> = {
  CONFIRMED: {
    style: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
    icon: Icons.shieldCheck,
    labelKey: 'success'
  },
  BROADCAST: {
    style: 'bg-blue-500/10 border-blue-500/20 text-blue-400 animate-pulse',
    icon: Icons.clock,
    labelKey: 'confirming'
  },
  FAILED: {
    style: 'bg-destructive/10 border-destructive/20 text-destructive',
    icon: Icons.alertCircle,
    labelKey: 'failed'
  },
  REQUESTED: {
    style: 'bg-amber-500/10 border-amber-500/20 text-amber-400',
    icon: Icons.spinner,
    labelKey: 'pending'
  }
};

export function PayoutStatusBadge({ status, className, showIcon = true }: PayoutStatusBadgeProps) {
  const t = useTranslations('wallet.status');
  const config = STATUS_CONFIG_MAP[status] ?? STATUS_CONFIG_MAP.REQUESTED;
  const IconComponent = config.icon;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-black uppercase tracking-wider shadow-sm leading-none shrink-0',
        config.style,
        className
      )}
    >
      {showIcon && <IconComponent className='size-3.5 shrink-0' />}
      {t(config.labelKey)}
    </span>
  );
}
