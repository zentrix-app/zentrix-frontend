'use client';

import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { usePwaInstall } from '@/hooks/use-pwa-install';

export function useInstallApp() {
  const t = useTranslations('pwa');
  const { isInstallable, isInstalled, promptInstall } = usePwaInstall();

  const install = async () => {
    const outcome = await promptInstall();
    if (outcome === 'accepted') toast.success(t('installed'));
  };

  return { canInstall: isInstallable && !isInstalled, install };
}
