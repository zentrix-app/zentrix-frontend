'use client';

import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { Icons } from '@/components/icons';
import { Switch } from '@/components/ui/switch';
import { ZIconTile, ZPill, zText } from '@/components/zentrix/primitives';
import { formatAmount } from '@/lib/format-number';
import { cn } from '@/lib/utils';

import { DEFAULT_AUTO_WITHDRAW_THRESHOLD } from '../constants';
import {
  isUnsupportedEndpointError,
  useAutoWithdrawConfig,
  useUpdateAutoWithdrawConfig
} from '../queries';
import type { PayoutWallet } from '../types';
import { TOUCH_TARGET } from '@/lib/touch-target';

interface AutoWithdrawSectionProps {
  payoutWallet: PayoutWallet | null;
  tenantId?: string;
  tenantUserId?: string;
}

export function AutoWithdrawSection({
  payoutWallet,
  tenantId,
  tenantUserId
}: AutoWithdrawSectionProps) {
  const t = useTranslations('walletCenter.autoWithdraw');
  const configQuery = useAutoWithdrawConfig(tenantId, tenantUserId);
  const updateConfig = useUpdateAutoWithdrawConfig();

  const backendUnsupported = configQuery.isError && isUnsupportedEndpointError(configQuery.error);
  const loadFailed = configQuery.isError && !backendUnsupported;
  const enabled = configQuery.data?.enabled ?? false;
  const threshold = configQuery.data?.threshold ?? DEFAULT_AUTO_WITHDRAW_THRESHOLD;
  const walletVerified = Boolean(payoutWallet?.verified);
  const idsReady = Boolean(tenantId && tenantUserId);

  const disabled =
    !idsReady ||
    !walletVerified ||
    backendUnsupported ||
    loadFailed ||
    configQuery.isLoading ||
    updateConfig.isPending;

  async function handleToggle(nextEnabled: boolean): Promise<void> {
    if (!tenantId || !tenantUserId || !payoutWallet?.verified) return;
    try {
      await updateConfig.mutateAsync({
        tenantId,
        tenantUserId,
        enabled: nextEnabled,
        threshold,
        payoutWalletId: payoutWallet.id
      });
      toast.success(nextEnabled ? t('toastEnabled', { threshold }) : t('toastDisabled'));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : t('toastError');
      toast.error(message);
    }
  }

  return (
    <div className='border-z-line bg-z-sunken flex items-center gap-3 rounded-[14px] border px-4 py-3'>
      <ZIconTile tone={enabled ? 'up' : 'neu'} size='sm'>
        <Icons.refresh size={15} />
      </ZIconTile>
      <div className='min-w-0 flex-1'>
        <div className='flex flex-wrap items-center gap-2'>
          <span className='text-[13px] font-semibold'>{t('title')}</span>
          {backendUnsupported ? (
            <ZPill tone='neu' className='h-5 text-[11px]'>
              {t('comingSoon')}
            </ZPill>
          ) : (
            enabled && (
              <ZPill tone='up' className='h-5 text-[11px]'>
                {t('active')}
              </ZPill>
            )
          )}
        </div>
        <p className='text-z-muted m-0 mt-0.5 text-[11px]'>
          {t('description', { threshold: formatAmount(threshold, 0) })}
        </p>
        {!walletVerified && (
          <p className='text-z-warn-text m-0 mt-1 text-[11px]'>{t('requiresWallet')}</p>
        )}
        {loadFailed && (
          <button
            type='button'
            onClick={() => void configQuery.refetch()}
            className={cn(
              TOUCH_TARGET,
              zText.link,
              'mt-1 cursor-pointer border-0 bg-transparent p-0 text-[11px] font-semibold'
            )}
          >
            {t('retry')}
          </button>
        )}
      </div>
      <Switch
        checked={enabled}
        disabled={disabled}
        aria-label={t('ariaLabel')}
        onCheckedChange={(checked) => void handleToggle(checked)}
      />
    </div>
  );
}
