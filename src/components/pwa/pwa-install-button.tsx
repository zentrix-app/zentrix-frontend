'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { useInstallApp } from '@/components/pwa/use-install-app';
import { useCurrentTenant } from '@/hooks/use-current-tenant';
import { cn } from '@/lib/utils';

interface PwaInstallButtonProps {
  className?: string;
  variant?: 'default' | 'outline' | 'ghost' | 'secondary';
  size?: 'default' | 'sm' | 'lg' | 'icon';
}

export function PwaInstallButton({
  className,
  variant = 'outline',
  size = 'sm'
}: PwaInstallButtonProps) {
  const t = useTranslations('pwa');
  const tenant = useCurrentTenant();
  const { canInstall, install } = useInstallApp();

  if (!canInstall) return null;

  return (
    <Button
      variant={variant}
      size={size}
      onClick={install}
      className={cn(
        'gap-1.5 font-semibold text-xs border-z-line2 bg-z-surface2 text-z-fg hover:bg-z-surface2 hover:border-z-primary-line hover:text-z-primary-text transition-colors',
        className
      )}
      title={t('installTitle', { brand: tenant.brand.name })}
    >
      <Icons.download className='size-3.5' />
      <span className='hidden sm:inline'>{t('installApp')}</span>
    </Button>
  );
}
