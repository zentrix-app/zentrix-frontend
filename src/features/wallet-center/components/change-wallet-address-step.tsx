'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { DialogClose } from '@/components/ui/dialog';
import { ZButton, zFieldClass, zText } from '@/components/zentrix/primitives';
import { useAppForm } from '@/components/ui/tanstack-form';
import { cn } from '@/lib/utils';
import { truncateHex } from '@/lib/format-address';
import { isBep20Address } from '../format';
import type { PayoutWalletErrorCode } from '../payout-wallet-errors';

interface ChangeWalletAddressStepProps {
  currentAddress: string | null;
  // Registers the wallet and sends the OTP; resolves to null on success
  onSendCode: (address: string) => Promise<PayoutWalletErrorCode | null>;
  onCancel: () => void;
}

type AddressError = 'required' | 'format' | 'same';

function addressErrorOf(value: string, current: string | null): AddressError | null {
  if (!value) return 'required';
  if (!isBep20Address(value)) return 'format';
  if (current && value.toLowerCase() === current.toLowerCase()) return 'same';
  return null;
}

export function ChangeWalletAddressStep({
  currentAddress,
  onSendCode,
  onCancel
}: ChangeWalletAddressStepProps) {
  const t = useTranslations('settingsCenter.walletDialog');
  const inputId = React.useId();
  const [error, setError] = React.useState<AddressError | null>(null);
  const [serverError, setServerError] = React.useState<PayoutWalletErrorCode | null>(null);
  const [sending, setSending] = React.useState(false);

  const form = useAppForm({
    defaultValues: {
      address: ''
    },
    onSubmit: async ({ value }) => {
      const trimmed = value.address.trim();
      const err = addressErrorOf(trimmed, currentAddress);
      setError(err);
      setServerError(null);
      if (err) return;
      setSending(true);
      setServerError(await onSendCode(trimmed));
      setSending(false);
    }
  });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        form.handleSubmit();
      }}
    >
      <div className='flex flex-col gap-4 p-5'>
        {currentAddress && (
          <div className='text-z-muted flex items-center justify-between gap-3 text-[12px]'>
            <span>{t('current')}</span>
            <span className={cn(zText.mono, 'text-z-text2')} title={currentAddress}>
              {truncateHex(currentAddress)}
            </span>
          </div>
        )}
        <div>
          <label className={zText.label} htmlFor={inputId}>
            {t('addressLabel')}
          </label>
          <form.AppField name='address'>
            {(field) => (
              <input
                id={inputId}
                value={field.state.value}
                placeholder='0x…'
                autoComplete='off'
                spellCheck={false}
                aria-invalid={error !== null || serverError !== null ? true : undefined}
                aria-describedby={`${inputId}-${error || serverError ? 'error' : 'hint'}`}
                disabled={sending}
                onChange={(e) => {
                  field.handleChange(e.target.value);
                  if (error) setError(null);
                  if (serverError) setServerError(null);
                }}
                onBlur={field.handleBlur}
                className={cn(
                  zFieldClass,
                  'font-mono text-[13px]',
                  (error || serverError) && 'border-z-down'
                )}
              />
            )}
          </form.AppField>
          {error || serverError ? (
            <div id={`${inputId}-error`} role='alert' className='text-z-down-text mt-2 text-[12px]'>
              {error ? t(`errors.${error}`) : t(`serverErrors.${serverError}`)}
            </div>
          ) : (
            <div id={`${inputId}-hint`} className='text-z-muted mt-2 text-[12px]'>
              {t('addressHint')}
            </div>
          )}
        </div>
        <div className='text-z-muted flex gap-2 text-[11px]'>
          <Icons.zInfo size={14} className='shrink-0' />
          <span>{t('caution')}</span>
        </div>
      </div>

      <div className='border-z-line flex justify-end gap-2 border-t px-5 py-4'>
        <DialogClose asChild>
          <ZButton onClick={onCancel}>{t('cancel')}</ZButton>
        </DialogClose>
        <ZButton type='submit' variant='primary' disabled={sending}>
          <Icons.mail size={16} /> {sending ? t('sending') : t('sendCode')}
        </ZButton>
      </div>
    </form>
  );
}
