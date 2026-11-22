'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import { PayoutStatus } from '../types';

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
    style: 'bg-z-primary/10 border-z-primary/20 text-z-primary',
    icon: Icons.shieldCheck,
    labelKey: 'success'
  },
  BROADCAST: {
    style: 'bg-z-info-soft border-z-info/25 text-z-info-text animate-pulse',
    icon: Icons.clock,
    labelKey: 'confirming'
  },
  FAILED: {
    style: 'bg-z-down-soft border-z-down/25 text-z-down-text',
    icon: Icons.alertCircle,
    labelKey: 'failed'
  },
  REQUESTED: {
    style: 'bg-z-warn-soft border-z-warn/25 text-z-warn-text',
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
