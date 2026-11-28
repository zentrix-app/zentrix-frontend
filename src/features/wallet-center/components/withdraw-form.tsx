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

import {
  WithdrawLockEnum,
  type PayoutWallet,
  type WithdrawConfig,
  type WithdrawLock
} from '../types';
import {
  formatBalance,
  formatInputAmount,
  maxWithdrawable,
  parseAmount,
  presetAmount,
  truncateHex
} from '../format';
import { WithdrawAmountErrorEnum, fractionDigits, withdrawAmountError } from '../schema';
import { mapWithdrawRequestError } from '../withdraw-errors';
import {
  DEFAULT_WITHDRAW_AMOUNT,
  WITHDRAW_AMOUNT_DECIMALS,
  WITHDRAW_FORM_PRESETS
} from '../constants';
import { useCreateWithdrawal } from '../queries';
import { createWithdrawAttemptKey } from '../withdraw-attempt-key';
import { WithdrawSummary } from './withdraw-summary';

// Locks the user resolves in Settings (adding or verifying a payout wallet)
const SETTINGS_LINK_LOCKS: ReadonlySet<WithdrawLock> = new Set([
  WithdrawLockEnum.NO_WALLET,
  WithdrawLockEnum.UNVERIFIED,
  WithdrawLockEnum.UNLINKED
]);

interface WithdrawFormProps {
  available: number;
  config: WithdrawConfig;
  payoutWallet: PayoutWallet | null;
  tenantId?: string;
  tenantUserId?: string;
  // Set when withdrawing is not possible yet; the whole form is disabled
  lock: WithdrawLock | null;
}

export function WithdrawForm({
  available,
  config,
  payoutWallet,
  tenantId,
  tenantUserId,
  lock
}: WithdrawFormProps) {
  const t = useTranslations('walletCenter.form');
  const createWithdrawal = useCreateWithdrawal();
  const locked = lock !== null;
  const attemptKey = React.useState(createWithdrawAttemptKey)[0];
  const limits = { min: config.minAmount, max: config.maxAmount, available };

  const form = useAppForm({
    defaultValues: {
      raw: formatAmount(lock ? 0 : DEFAULT_WITHDRAW_AMOUNT)
    },
    onSubmit: async ({ value }) => {
      const p = parseAmount(value.raw);
      if (locked || withdrawAmountError(value.raw, limits) !== null) return;
      if (!payoutWallet?.address) {
        toast.error('Vui lòng thiết lập ví nhận tiền trước khi rút');
        return;
      }
      // Reused on retry after an unknown-outcome error so the backend dedupes it
      const idempotencyKey = attemptKey.keyFor(p, payoutWallet.id ?? payoutWallet.address);
      try {
        await createWithdrawal.mutateAsync({
          tenantId,
          tenantUserId,
          payoutWalletId: payoutWallet.id,
          userWalletId: payoutWallet.id,
          amount: p,
          walletAddress: payoutWallet.address,
          idempotencyKey
        });
        attemptKey.reset();
        const receiveAmt = Math.max(0, p - config.networkFee);
        toast.success(t('toastSuccess', { amount: formatAmount(p) }), {
          description: t('toastDescription', {
            receive: formatAmount(receiveAmt),
            wallet: payoutWallet ? truncateHex(payoutWallet.address) : ''
          })
        });
        form.setFieldValue('raw', '0');
      } catch (err: unknown) {
        const known = mapWithdrawRequestError(err);
        const msg = err instanceof Error ? err.message : 'Lỗi khi tạo yêu cầu rút tiền';
        toast.error(known ? t(known.key, known.values) : msg);
      }
    }
  });

  const raw = useStore(form.store, (s) => s.values.raw);
  const parsed = parseAmount(raw);
  const amount = Number.isNaN(parsed) ? 0 : parsed;
  const receive = Math.max(0, amount - config.networkFee);
  const after = available - amount;

  // A locked form shows its reason instead of field errors
  const amountError = locked ? null : withdrawAmountError(raw, limits);
  const maxLabel = formatAmount(config.maxAmount, 0);
  const errorMessages: Record<WithdrawAmountErrorEnum, () => string> = {
    [WithdrawAmountErrorEnum.EMPTY]: () => t('errorEmpty'),
    [WithdrawAmountErrorEnum.PRECISION]: () =>
      t('errorPrecision', { decimals: WITHDRAW_AMOUNT_DECIMALS }),
    [WithdrawAmountErrorEnum.MIN]: () => t('errorMin', { min: formatAmount(config.minAmount, 0) }),
    [WithdrawAmountErrorEnum.LIMIT]: () => t('errorLimit', { max: maxLabel }),
    [WithdrawAmountErrorEnum.AVAILABLE]: () => t('errorMax', { available: formatAmount(available) })
  };
  const error = amountError ? errorMessages[amountError]() : null;

  const walletShort = payoutWallet ? truncateHex(payoutWallet.address) : '';

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    form.setFieldValue('raw', e.target.value.replace(/[^\d.,]/g, ''));
  }

  // Reformat without rounding; over-precise input stays as typed so the error shows
  function handleBlur() {
    const tooPrecise = fractionDigits(raw.replace(/,/g, '').trim()) > WITHDRAW_AMOUNT_DECIMALS;
    if (!Number.isNaN(parsed) && !tooPrecise) {
      form.setFieldValue('raw', formatInputAmount(parsed));
    }
  }

  function handlePreset(percent: number) {
    form.setFieldValue('raw', formatAmount(presetAmount(available, percent)));
  }

  function handleMax() {
    form.setFieldValue('raw', formatInputAmount(maxWithdrawable(available, config.maxAmount)));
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
                error
                  ? 'withdraw-amount-error withdraw-amount-limit'
                  : locked
                    ? 'withdraw-lock'
                    : 'withdraw-amount-limit'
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
          <div id='withdraw-amount-limit' className='text-z-muted mt-2 text-[12px]'>
            {t('limitHint', { max: maxLabel })}
          </div>
        </div>
        <div>
          <div className={zText.label}>{t('payoutWallet')}</div>
          <div className='border-z-line bg-z-sunken flex items-center gap-3 rounded-[14px] border px-3.5 py-3'>
            <ZIconTile tone={payoutWallet ? 'pri' : 'neu'} size='sm'>
              <Icons.zWallet size={16} />
            </ZIconTile>
            <span className='min-w-0 flex-1'>
              {payoutWallet ? (
                <span className={cn(zText.mono, 'block font-bold')} title={payoutWallet.address}>
                  {walletShort}
                </span>
              ) : (
                <span className='text-z-text2 block font-semibold'>{t('noWallet')}</span>
              )}
              <span className='text-z-muted text-[11px]'>{t('network')}</span>
            </span>
            <Link
              href={ROUTES.DASHBOARD.SETTING}
              className={cn(zText.link, 'text-[12px] font-semibold')}
            >
              {payoutWallet ? t('change') : t('addWallet')}
            </Link>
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
              {SETTINGS_LINK_LOCKS.has(lock) && (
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
    </ZCard>
  );
}
