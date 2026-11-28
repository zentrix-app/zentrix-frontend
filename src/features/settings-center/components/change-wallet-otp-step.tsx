'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { DialogClose } from '@/components/ui/dialog';
import { useAppForm } from '@/components/ui/tanstack-form';
import { ZButton, zText } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import { MOCK_OTP, OTP_LENGTH, OTP_MAX_ATTEMPTS, OTP_RESEND_AFTER_SECONDS } from '../constants';
import { formatCountdown, truncateHex } from '../format';
import { OtpDigitInputs, focusOtpDigit } from './otp-digit-inputs';
import { useOtpSession } from './use-otp-session';

interface ChangeWalletOtpStepProps {
  address: string;
  maskedEmail: string;
  onEditAddress: () => void;
  onVerified: (address: string) => void;
  onClose: () => void;
}

const EMPTY_DIGITS: string[] = Array.from({ length: OTP_LENGTH }, () => '');

export function ChangeWalletOtpStep({
  address,
  maskedEmail,
  onEditAddress,
  onVerified,
  onClose
}: ChangeWalletOtpStepProps) {
  const t = useTranslations('settingsCenter.walletDialog');
  const inputId = React.useId();
  const digitRefs = React.useRef<(HTMLInputElement | null)[]>([]);
  const session = useOtpSession();
  const { attempts, wrong, locked, expired, blocked, canResend, elapsed, remaining } = session;

  const form = useAppForm({
    defaultValues: { digits: EMPTY_DIGITS },
    onSubmit: ({ value }) => {
      if (value.digits.join('').length < OTP_LENGTH || blocked) return;
      if (value.digits.join('') === MOCK_OTP) {
        onVerified(address);
        onClose();
        toast.success(t('otp.success'), {
          description: t('otp.successDescription', { address: truncateHex(address) })
        });
        return;
      }
      session.recordFailure();
      if (attempts + 1 < OTP_MAX_ATTEMPTS) focusOtpDigit(digitRefs, 0);
    }
  });

  React.useEffect(() => {
    focusOtpDigit(digitRefs, 0);
  }, [session.sentAt]);

  function handleResend(): void {
    session.restart();
    form.reset();
    toast(t('otp.resent', { email: maskedEmail }));
  }

  let otpMessage: string | null = null;
  if (locked) otpMessage = t('otp.locked', { max: OTP_MAX_ATTEMPTS });
  else if (expired) otpMessage = t('otp.expired');
  else if (wrong) otpMessage = t('otp.wrong', { count: OTP_MAX_ATTEMPTS - attempts });

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        form.handleSubmit();
      }}
    >
      <div className='flex flex-col gap-4 p-5'>
        <div>
          <div className='bg-z-sunken border-z-line rounded-xl border px-3.5 py-2.5 font-mono text-[13px] break-all'>
            {address}
          </div>
          <button
            type='button'
            onClick={onEditAddress}
            className={cn(zText.link, 'mt-1.5 cursor-pointer text-[12px] font-semibold')}
          >
            {t('otp.editAddress')}
          </button>
        </div>
        <fieldset className='m-0 border-0 p-0'>
          <legend className='mb-2 p-0 text-[13px] font-semibold'>{t('otp.legend')}</legend>
          <form.AppField name='digits'>
            {(field) => (
              <OtpDigitInputs
                digits={field.state.value}
                refs={digitRefs}
                invalid={wrong || locked}
                disabled={blocked}
                describedBy={otpMessage ? `${inputId}-otp-msg` : undefined}
                onDigitsChange={(next) => {
                  field.handleChange(next);
                  session.clearWrong();
                }}
              />
            )}
          </form.AppField>
          {otpMessage && (
            <div
              id={`${inputId}-otp-msg`}
              role='alert'
              className='text-z-down-text mt-2 text-[12px]'
            >
              {otpMessage}
            </div>
          )}
        </fieldset>
        <div className='text-z-muted flex flex-wrap items-center justify-between gap-2 text-[12px]'>
          <span>
            {expired ? (
              t('otp.expiredShort')
            ) : (
              <>
                {t('otp.expiresIn')}{' '}
                <b className='num text-z-fg font-semibold'>{formatCountdown(remaining)}</b>
              </>
            )}
          </span>
          <button
            type='button'
            disabled={!canResend}
            onClick={handleResend}
            className={cn(
              zText.link,
              'cursor-pointer font-semibold disabled:text-z-muted disabled:cursor-not-allowed'
            )}
          >
            {canResend
              ? t('otp.resend')
              : t('otp.resendIn', { seconds: Math.ceil(OTP_RESEND_AFTER_SECONDS - elapsed) })}
          </button>
        </div>
        <div className='text-z-muted text-[11px]'>{t('otp.devHint', { code: MOCK_OTP })}</div>
      </div>

      <div className='border-z-line flex justify-end gap-2 border-t px-5 py-4'>
        <DialogClose asChild>
          <ZButton onClick={onClose}>{t('cancel')}</ZButton>
        </DialogClose>
        <form.Subscribe selector={(state) => state.values.digits.join('').length}>
          {(codeLength) => (
            <ZButton type='submit' variant='primary' disabled={codeLength < OTP_LENGTH || blocked}>
              {t('otp.verify')}
            </ZButton>
          )}
        </form.Subscribe>
      </div>
    </form>
  );
}
