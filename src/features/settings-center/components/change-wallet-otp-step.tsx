'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { DialogClose } from '@/components/ui/dialog';
import { ZButton, zFieldClass, zText } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import { SETTINGS_CONSTANTS } from '../constants';
import { formatCountdown, truncateHex } from '../format';
import { useOtpDigits } from '../hooks/use-otp-digits';
import { CODE_DEAD_ERRORS, PayoutWalletErrorCode } from '../payout-wallet-errors';

interface ChangeWalletOtpStepProps {
  address: string;
  maskedEmail: string;
  onEditAddress: () => void;
  // Each resolves to null on success or the mapped backend error
  onVerify: (code: string) => Promise<PayoutWalletErrorCode | null>;
  onResend: () => Promise<PayoutWalletErrorCode | null>;
  onClose: () => void;
}

const {
  OTP_LENGTH,
  OTP_TTL_SECONDS,
  OTP_MAX_ATTEMPTS,
  OTP_RESEND_COOLDOWN_SECONDS: RESEND_AFTER_SECONDS
} = SETTINGS_CONSTANTS;

enum OtpAction {
  VERIFY = 'verify',
  RESEND = 'resend'
}

export function ChangeWalletOtpStep({
  address,
  maskedEmail,
  onEditAddress,
  onVerify,
  onResend,
  onClose
}: ChangeWalletOtpStepProps) {
  const t = useTranslations('settingsCenter.walletDialog');
  const inputId = React.useId();

  const [attempts, setAttempts] = React.useState(0);
  const [wrong, setWrong] = React.useState(false);
  const [deadReason, setDeadReason] = React.useState<PayoutWalletErrorCode | null>(null);
  const [serverError, setServerError] = React.useState<PayoutWalletErrorCode | null>(null);
  const [pendingAction, setPendingAction] = React.useState<OtpAction | null>(null);
  const [sentAt, setSentAt] = React.useState(() => Date.now());
  const [now, setNow] = React.useState(() => Date.now());

  const otp = useOtpDigits(() => {
    setWrong(false);
    setServerError(null);
  });

  const busy = pendingAction !== null;
  const elapsed = (now - sentAt) / 1000;
  const remaining = OTP_TTL_SECONDS - elapsed;
  const locked = deadReason === PayoutWalletErrorCode.ATTEMPTS_EXCEEDED;
  const expired = remaining <= 0 || (deadReason !== null && !locked);
  const blocked = locked || expired;
  const canResend = !busy && (blocked || elapsed >= RESEND_AFTER_SECONDS);

  React.useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  async function handleResend(): Promise<void> {
    setPendingAction(OtpAction.RESEND);
    const error = await onResend();
    setPendingAction(null);
    if (error) {
      setServerError(error);
      return;
    }
    const ts = Date.now();
    setSentAt(ts);
    setNow(ts);
    otp.reset();
    setAttempts(0);
    setWrong(false);
    setDeadReason(null);
    setServerError(null);
    toast(t('otp.resent', { email: maskedEmail }));
  }

  async function handleVerify(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    if (otp.code.length < OTP_LENGTH || blocked || busy) return;
    setPendingAction(OtpAction.VERIFY);
    const error = await onVerify(otp.code);
    setPendingAction(null);
    if (!error) {
      onClose();
      toast.success(t('otp.success'), {
        description: t('otp.successDescription', { address: truncateHex(address) })
      });
      return;
    }
    if (error === PayoutWalletErrorCode.WRONG_CODE) {
      setAttempts(attempts + 1);
      setWrong(true);
      otp.focusDigit(0);
    } else if (CODE_DEAD_ERRORS.has(error)) {
      setDeadReason(error);
    } else {
      setServerError(error);
    }
  }

  let otpMessage: string | null = null;
  if (serverError) otpMessage = t(`serverErrors.${serverError}`);
  else if (locked) otpMessage = t('otp.locked', { max: OTP_MAX_ATTEMPTS });
  else if (deadReason === PayoutWalletErrorCode.NO_ACTIVE_CODE) otpMessage = t('otp.noActiveCode');
  else if (expired) otpMessage = t('otp.expired');
  else if (wrong) otpMessage = t('otp.wrong', { count: Math.max(1, OTP_MAX_ATTEMPTS - attempts) });

  return (
    <form onSubmit={handleVerify} noValidate>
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
          <div className='flex justify-between gap-2'>
            {otp.digits.map((digit, index) => (
              <input
                key={index}
                ref={(el) => {
                  otp.digitRefs.current[index] = el;
                }}
                value={digit}
                inputMode='numeric'
                autoComplete={index === 0 ? 'one-time-code' : 'off'}
                aria-label={t('otp.digit', { index: index + 1 })}
                aria-invalid={wrong || locked ? true : undefined}
                aria-describedby={otpMessage ? `${inputId}-otp-msg` : undefined}
                disabled={blocked}
                onChange={(event) => otp.handleChange(index, event.target.value)}
                onKeyDown={(event) => otp.handleKeyDown(index, event)}
                onPaste={otp.handlePaste}
                onFocus={(event) => event.target.select()}
                className={cn(
                  zFieldClass,
                  'num h-12 w-full min-w-0 px-0 text-center text-[20px] font-bold',
                  (wrong || locked) && 'border-z-down',
                  'disabled:cursor-not-allowed disabled:opacity-60'
                )}
              />
            ))}
          </div>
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
              'disabled:text-z-muted cursor-pointer font-semibold disabled:cursor-not-allowed'
            )}
          >
            {canResend || busy
              ? t('otp.resend')
              : t('otp.resendIn', { seconds: Math.ceil(RESEND_AFTER_SECONDS - elapsed) })}
          </button>
        </div>
      </div>

      <div className='border-z-line flex justify-end gap-2 border-t px-5 py-4'>
        <DialogClose asChild>
          <ZButton onClick={onClose}>{t('cancel')}</ZButton>
        </DialogClose>
        <ZButton
          type='submit'
          variant='primary'
          disabled={otp.code.length < OTP_LENGTH || blocked || busy}
        >
          {pendingAction === OtpAction.VERIFY ? t('otp.verifying') : t('otp.verify')}
        </ZButton>
      </div>
    </form>
  );
}
