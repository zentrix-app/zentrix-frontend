'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { usePwaInstall } from '@/hooks/use-pwa-install';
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
  const { isInstallable, isInstalled, promptInstall } = usePwaInstall();

  if (!isInstallable || isInstalled) {
    return null;
  }

  const handleInstall = async () => {
    const outcome = await promptInstall();
    if (outcome === 'accepted') {
      toast.success('Cài đặt ứng dụng thành công!');
    }
  };

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleInstall}
      className={cn(
        'gap-1.5 font-semibold text-xs border-primary/30 text-primary hover:bg-primary/10 transition-colors',
        className
      )}
      title='Cài đặt Zentrix Dashboard về máy'
    >
      <Icons.download className='size-3.5' />
      <span className='hidden sm:inline'>Cài đặt App</span>
    </Button>
  );
}
