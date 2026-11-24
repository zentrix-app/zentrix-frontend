'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { usePwaInstall } from '@/hooks/use-pwa-install';
import { useCurrentTenant } from '@/hooks/use-current-tenant';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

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
  const { isInstallable, isInstalled, promptInstall } = usePwaInstall();

  if (!isInstallable || isInstalled) {
    return null;
  }

  const handleInstall = async () => {
    const outcome = await promptInstall();
    if (outcome === 'accepted') {
      toast.success(t('installed'));
    }
  };

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleInstall}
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
