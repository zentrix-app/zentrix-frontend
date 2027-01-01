'use client';

import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { Icons } from '@/components/icons';
import { Switch } from '@/components/ui/switch';
import { ZIconTile, ZPill, zText } from '@/components/zentrix/primitives';
import { formatAmount } from '@/lib/format-number';
import { isUnsupportedEndpointError } from '@/lib/services/api-error';
import { loadErrorReason, LoadErrorReason } from '@/lib/services/load-error';
import { cn } from '@/lib/utils';

import { UNKNOWN_VALUE } from '../constants';
import { useAutoWithdrawConfig, useUpdateAutoWithdrawConfig } from '../queries';
import type { PayoutWallet } from '../types';
import { mapWithdrawRequestError } from '../withdraw-errors';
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
  const tForm = useTranslations('walletCenter.form');
  const tCommon = useTranslations('common');
  const configQuery = useAutoWithdrawConfig(tenantId, tenantUserId);
  const updateConfig = useUpdateAutoWithdrawConfig();

  const backendUnsupported = configQuery.isError && isUnsupportedEndpointError(configQuery.error);
  const loadFailed = configQuery.isError && !backendUnsupported;
  const enabled = configQuery.data?.enabled ?? false;
  const threshold = configQuery.data?.threshold;
  // Only an explicit false from the backend means the platform switched it off
  const switchedOff = configQuery.data?.available === false;
  const lastError = configQuery.data?.lastError;
  const knownError = lastError ? mapWithdrawRequestError(new Error(lastError)) : null;
  const walletVerified = Boolean(payoutWallet?.verified);
  const idsReady = Boolean(tenantId && tenantUserId);

  const disabled =
    !idsReady ||
    threshold === undefined ||
    !walletVerified ||
    backendUnsupported ||
    switchedOff ||
    loadFailed ||
    configQuery.isLoading ||
    updateConfig.isPending;

  function failureText(err: unknown): string {
    const known = mapWithdrawRequestError(err);
    if (known) return tForm(known.key, known.values);
    const reason = loadErrorReason(err);
    return reason === LoadErrorReason.GENERIC ? t('toastError') : tCommon(`loadErrors.${reason}`);
  }

  async function handleToggle(nextEnabled: boolean): Promise<void> {
    if (!tenantId || !tenantUserId || !payoutWallet?.verified || threshold === undefined) return;
    try {
      await updateConfig.mutateAsync({
        tenantId,
        tenantUserId,
        enabled: nextEnabled,
        threshold,
        payoutWalletId: payoutWallet.id
      });
      toast.success(
        nextEnabled
          ? t('toastEnabled', { threshold: formatAmount(threshold, 0) })
          : t('toastDisabled')
      );
    } catch (err: unknown) {
      toast.error(failureText(err));
    }
  }

  return (
    <div className='border-z-line bg-z-sunken grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 rounded-[14px] border px-4 py-3'>
      <ZIconTile tone={enabled ? 'up' : 'neu'} size='sm' className='min-[701px]:row-span-2'>
        <Icons.refresh size={15} />
      </ZIconTile>
      <div className='flex flex-wrap items-center gap-2'>
        <span className='text-[13px] font-semibold'>{t('title')}</span>
        {backendUnsupported || switchedOff ? (
          <ZPill tone='neu' className='h-5 text-[11px]'>
            {backendUnsupported ? t('comingSoon') : t('paused')}
          </ZPill>
        ) : (
          enabled && (
            <ZPill tone='up' className='h-5 text-[11px]'>
              {t('active')}
            </ZPill>
          )
        )}
      </div>
      <Switch
        checked={enabled}
        disabled={disabled}
        className='min-[701px]:row-span-2'
        aria-label={t('ariaLabel')}
        onCheckedChange={(checked) => void handleToggle(checked)}
      />
      {/* Full width on phones, beside the icon from 701px */}
      <div className='min-w-0 max-[700px]:col-span-full max-[700px]:mt-1.5'>
        <p className='text-z-muted m-0 mt-0.5 text-[11px] max-[700px]:text-[12px]'>
          {t('description', {
            threshold: threshold === undefined ? UNKNOWN_VALUE : formatAmount(threshold, 0)
          })}
        </p>
        {switchedOff && (
          <p className='text-z-warn-text m-0 mt-1 text-[11px] max-[700px]:text-[12px]'>
            {t('unavailable')}
          </p>
        )}
        {lastError && (
          <p className='text-z-warn-text m-0 mt-1 text-[11px] max-[700px]:text-[12px] break-words'>
            {t('lastError', {
              reason: knownError ? tForm(knownError.key, knownError.values) : t('unknownReason')
            })}
          </p>
        )}
        {!walletVerified && (
          <p className='text-z-warn-text m-0 mt-1 text-[11px] max-[700px]:text-[12px]'>
            {t('requiresWallet')}
          </p>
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
    </div>
  );
}
