'use client';

import * as React from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { Icons } from '@/components/icons';
import {
  ZButton,
  ZCard,
  ZCardBody,
  ZCardHeader,
  ZIconTile,
  ZNote,
  ZPill,
  zFieldClass,
  zText
} from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { formatAmount } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { useStore } from '@tanstack/react-form';
import { useAppForm } from '@/components/ui/tanstack-form';

import type { PayoutWallet, WithdrawConfig, WithdrawLock } from '../types';
import { formatBalance, parseAmount, presetAmount, truncateHex } from '../format';
import { DEFAULT_WITHDRAW_AMOUNT, WITHDRAW_FORM_PRESETS } from '../constants';
import { useCreateWithdrawal } from '../queries';
import dynamic from 'next/dynamic';
import { WithdrawSummary } from './withdraw-summary';

const ChangeWalletDialog = dynamic(
  () =>
    import('@/features/settings-center/components/change-wallet-dialog').then(
      (mod) => mod.ChangeWalletDialog
    ),
  { ssr: false }
);

interface WithdrawFormProps {
  available: number;
  config: WithdrawConfig;
  payoutWallet: PayoutWallet | null;
  maskedEmail?: string;
  tenantId?: string;
  tenantUserId?: string;
  // Set when withdrawing is not possible yet; the whole form is disabled
  lock: WithdrawLock | null;
}

export function WithdrawForm({
  available,
  config,
  payoutWallet,
  maskedEmail,
  tenantId,
  tenantUserId,
  lock
}: WithdrawFormProps) {
  const t = useTranslations('walletCenter.form');
  const createWithdrawal = useCreateWithdrawal();
  const locked = lock !== null;

  const [walletDialogOpen, setWalletDialogOpen] = React.useState(false);
  const [activeWallet, setActiveWallet] = React.useState<PayoutWallet | null>(payoutWallet);

  React.useEffect(() => {
    setActiveWallet(payoutWallet);
  }, [payoutWallet]);

  const currentWallet = activeWallet ?? payoutWallet;

  const form = useAppForm({
    defaultValues: {
      raw: formatAmount(lock ? 0 : DEFAULT_WITHDRAW_AMOUNT)
    },
    onSubmit: async ({ value }) => {
      const p = parseAmount(value.raw);
      if (locked || Number.isNaN(p) || p < config.minAmount || p > available) return;
      if (!currentWallet?.address) {
        toast.error('Vui lòng thiết lập ví nhận tiền trước khi rút');
        return;
      }
      try {
        await createWithdrawal.mutateAsync({
          tenantId,
          tenantUserId,
          payoutWalletId: currentWallet.id,
          userWalletId: currentWallet.id,
          amount: p,
          walletAddress: currentWallet.address
        });
        const receiveAmt = Math.max(0, p - config.networkFee);
        toast.success(t('toastSuccess', { amount: formatAmount(p) }), {
          description: t('toastDescription', {
            receive: formatAmount(receiveAmt),
            wallet: currentWallet ? truncateHex(currentWallet.address) : ''
          })
        });
        form.setFieldValue('raw', '0');
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Lỗi khi tạo yêu cầu rút tiền';
        toast.error(msg);
      }
    }
  });

  const raw = useStore(form.store, (s) => s.values.raw);
  const parsed = parseAmount(raw);
  const amount = Number.isNaN(parsed) ? 0 : parsed;
  const receive = Math.max(0, amount - config.networkFee);
  const after = available - amount;

  // A locked form shows its reason instead of field errors
  let error: string | null = null;
  if (locked) error = null;
  else if (Number.isNaN(parsed) || parsed === 0) error = t('errorEmpty');
  else if (parsed < config.minAmount)
    error = t('errorMin', { min: formatAmount(config.minAmount, 0) });
  else if (parsed > available) error = t('errorMax', { available: formatAmount(available) });

  const walletShort = payoutWallet ? truncateHex(payoutWallet.address) : '';

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    form.setFieldValue('raw', e.target.value.replace(/[^\d.,]/g, ''));
  }

  function handleBlur() {
    if (!Number.isNaN(parsed)) {
      form.setFieldValue('raw', formatAmount(parsed));
    }
  }

  function handlePreset(percent: number) {
    form.setFieldValue('raw', formatAmount(presetAmount(available, percent)));
  }

  function handleMax() {
    form.setFieldValue('raw', formatAmount(available));
  }

  return (
    <ZCard span={4} aria-label={t('ariaLabel')} className='row-span-2'>
      <ZCardHeader
        title={t('title')}
        action={
          payoutWallet?.verified ? (
            <ZPill tone='up'>
              <Icons.zShieldCheck size={13} strokeWidth={2.2} /> {t('verified')}
            </ZPill>
          ) : null
        }
      />
      <ZCardBody className='gap-[18px]'>
        <div>
          <label className={zText.label} htmlFor='withdraw-amount'>
            {t('amount')}
          </label>
          <div className='relative'>
            <input
              id='withdraw-amount'
              className={cn(
                zFieldClass,
                'num h-16 pr-20 text-[28px] font-bold tracking-[-0.01em]',
                error && 'border-z-down',
                'disabled:cursor-not-allowed disabled:opacity-60'
              )}
              value={raw}
              disabled={locked}
              inputMode='decimal'
              autoComplete='off'
              aria-invalid={error ? true : undefined}
              aria-describedby={
                error ? 'withdraw-amount-error' : locked ? 'withdraw-lock' : undefined
              }
              onChange={handleChange}
              onBlur={handleBlur}
            />
            <span className='text-z-muted pointer-events-none absolute top-5 right-4 font-semibold'>
              {t('unit')}
            </span>
          </div>
          <div className='mt-2.5 flex gap-1.5'>
            {WITHDRAW_FORM_PRESETS.map((percent) => (
              <ZButton
                key={percent}
                size='sm'
                className='flex-1'
                disabled={locked}
                onClick={() => handlePreset(percent)}
              >
                {percent}%
              </ZButton>
            ))}
            <ZButton
              size='sm'
              variant='soft'
              className='flex-1'
              disabled={locked}
              onClick={handleMax}
            >
              {t('max')}
            </ZButton>
          </div>
          {error && (
            <div
              id='withdraw-amount-error'
              role='alert'
              className='text-z-down-text mt-2 text-[12px]'
            >
              {error}
            </div>
          )}
        </div>
        <div>
          <div className={zText.label}>{t('payoutWallet')}</div>
          <div className='border-z-line bg-z-sunken flex items-center gap-3 rounded-[14px] border px-3.5 py-3'>
            <ZIconTile tone={currentWallet ? 'pri' : 'neu'} size='sm'>
              <Icons.zWallet size={16} />
            </ZIconTile>
            <span className='min-w-0 flex-1'>
              {currentWallet ? (
                <span className={cn(zText.mono, 'block font-bold')} title={currentWallet.address}>
                  {walletShort}
                </span>
              ) : (
                <span className='text-z-text2 block font-semibold'>{t('noWallet')}</span>
              )}
              <span className='text-z-muted text-[11px]'>{t('network')}</span>
            </span>
            <button
              type='button'
              onClick={() => setWalletDialogOpen(true)}
              className={cn(
                zText.link,
                'cursor-pointer border-0 bg-transparent p-0 text-[12px] font-semibold'
              )}
            >
              {currentWallet ? t('change') : t('addWallet')}
            </button>
          </div>
        </div>
        <WithdrawSummary
          amount={amount}
          networkFee={config.networkFee}
          receive={receive}
          after={after}
        />
        {lock && (
          <ZNote
            id='withdraw-lock'
            className={cn(
              'text-z-text2',
              lock === 'negative'
                ? 'border-z-down-soft bg-z-down-soft'
                : 'border-z-warn-soft bg-z-warn-soft'
            )}
          >
            <Icons.zInfo
              size={14}
              className={cn('mt-0.5 shrink-0', lock === 'negative' ? 'text-z-down' : 'text-z-warn')}
            />
            <span className='min-w-0'>
              {t(`lock.${lock}`, { balance: formatBalance(available) })}
              {lock === 'unlinked' && (
                <>
                  {' '}
                  <Link
                    href={`${ROUTES.DASHBOARD.OVERVIEW}#link-agent`}
                    className={cn(zText.link, 'font-semibold')}
                  >
                    {t('lock.linkAgent')}
                  </Link>
                  {' · '}
                </>
              )}
              {lock !== 'negative' && (
                <>
                  {lock !== 'unlinked' && ' '}
                  <Link href={ROUTES.DASHBOARD.SETTING} className={cn(zText.link, 'font-semibold')}>
                    {t('lock.settingsLink')}
                  </Link>
                </>
              )}
            </span>
          </ZNote>
        )}
        <ZButton
          variant='primary'
          size='lg'
          className='w-full'
          disabled={locked || error !== null || createWithdrawal.isPending}
          aria-describedby={locked ? 'withdraw-lock' : undefined}
          onClick={() => form.handleSubmit()}
        >
          {createWithdrawal.isPending
            ? 'Đang gửi yêu cầu...'
            : locked
              ? t('submitLocked')
              : t('submit', { amount: formatAmount(amount) })}
        </ZButton>
        <div className='text-z-muted flex items-start gap-2 text-[11px]'>
          <Icons.zInfo size={14} className='shrink-0' />
          <span>{t('note')}</span>
        </div>
      </ZCardBody>
      <ChangeWalletDialog
        open={walletDialogOpen}
        onOpenChange={setWalletDialogOpen}
        currentAddress={currentWallet?.address ?? null}
        maskedEmail={maskedEmail || 'u•••r@zentrix.io'}
        onVerified={(newAddress) => {
          setActiveWallet({
            id: currentWallet?.id ?? 'wallet-default',
            address: newAddress,
            verified: true
          });
          toast.success('Đã cập nhật ví nhận tiền');
        }}
      />
    </ZCard>
  );
}
