'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { DialogClose } from '@/components/ui/dialog';
import { ZButton, zFieldClass, zText } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import { formatCountdown, truncateHex } from '../utils/format';

interface ChangeWalletOtpStepProps {
  address: string;
  maskedEmail: string;
  onEditAddress: () => void;
  onVerified: (address: string) => void;
  onClose: () => void;
}

const OTP_LENGTH = 6;
const OTP_TTL_SECONDS = 15 * 60;
const RESEND_AFTER_SECONDS = 60;
const MAX_ATTEMPTS = 6;
const MOCK_OTP = '123456';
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

  const [digits, setDigits] = React.useState<string[]>(EMPTY_DIGITS);
  const [attempts, setAttempts] = React.useState(0);
  const [wrong, setWrong] = React.useState(false);
  const [sentAt, setSentAt] = React.useState(() => Date.now());
  const [now, setNow] = React.useState(() => Date.now());

  const elapsed = (now - sentAt) / 1000;
  const remaining = OTP_TTL_SECONDS - elapsed;
  const expired = remaining <= 0;
  const locked = attempts >= MAX_ATTEMPTS;
  const blocked = locked || expired;
  const canResend = blocked || elapsed >= RESEND_AFTER_SECONDS;
  const code = digits.join('');

  React.useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  React.useEffect(() => {
    digitRefs.current[0]?.focus();
  }, [sentAt]);

  function focusDigit(index: number): void {
    const el = digitRefs.current[Math.max(0, Math.min(OTP_LENGTH - 1, index))];
    el?.focus();
    el?.select();
  }

  function fillDigits(start: number, chars: string): void {
    const next = [...digits];
    const usable = chars.slice(0, OTP_LENGTH - start);
    usable.split('').forEach((char, offset) => {
      next[start + offset] = char;
    });
    setDigits(next);
    setWrong(false);
    focusDigit(start + usable.length);
  }

  function handleDigitChange(index: number, value: string): void {
    const chars = value.replace(/\D/g, '');
    if (chars.length > 2) {
      fillDigits(index, chars);
      return;
    }
    const next = [...digits];
    next[index] = chars.slice(-1);
    setDigits(next);
    setWrong(false);
    if (next[index] && index < OTP_LENGTH - 1) focusDigit(index + 1);
  }

  function handleDigitKeyDown(index: number, event: React.KeyboardEvent<HTMLInputElement>): void {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      event.preventDefault();
      const next = [...digits];
      next[index - 1] = '';
      setDigits(next);
      focusDigit(index - 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focusDigit(index - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      focusDigit(index + 1);
    }
  }

  function handleDigitPaste(event: React.ClipboardEvent<HTMLInputElement>): void {
    event.preventDefault();
    const chars = event.clipboardData.getData('text').replace(/\D/g, '');
    if (chars) fillDigits(0, chars);
  }

  function handleResend(): void {
    const ts = Date.now();
    setSentAt(ts);
    setNow(ts);
    setDigits(EMPTY_DIGITS);
    setAttempts(0);
    setWrong(false);
    toast(t('otp.resent', { email: maskedEmail }));
  }

  function handleVerify(e: React.FormEvent): void {
    e.preventDefault();
    if (code.length < OTP_LENGTH || blocked) return;
    if (code === MOCK_OTP) {
      onVerified(address);
      onClose();
      toast.success(t('otp.success'), {
        description: t('otp.successDescription', { address: truncateHex(address) })
      });
      return;
    }
    setAttempts(attempts + 1);
    setWrong(true);
    if (attempts + 1 < MAX_ATTEMPTS) focusDigit(0);
  }

  let otpMessage: string | null = null;
  if (locked) otpMessage = t('otp.locked', { max: MAX_ATTEMPTS });
  else if (expired) otpMessage = t('otp.expired');
  else if (wrong) otpMessage = t('otp.wrong', { count: MAX_ATTEMPTS - attempts });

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
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(el) => {
                  digitRefs.current[index] = el;
                }}
                value={digit}
                inputMode='numeric'
                autoComplete={index === 0 ? 'one-time-code' : 'off'}
                aria-label={t('otp.digit', { index: index + 1 })}
                aria-invalid={wrong || locked ? true : undefined}
                aria-describedby={otpMessage ? `${inputId}-otp-msg` : undefined}
                disabled={blocked}
                onChange={(event) => handleDigitChange(index, event.target.value)}
                onKeyDown={(event) => handleDigitKeyDown(index, event)}
                onPaste={handleDigitPaste}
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
              'cursor-pointer font-semibold disabled:text-z-muted disabled:cursor-not-allowed'
            )}
          >
            {canResend
              ? t('otp.resend')
              : t('otp.resendIn', { seconds: Math.ceil(RESEND_AFTER_SECONDS - elapsed) })}
          </button>
        </div>
        <div className='text-z-muted text-[11px]'>{t('otp.devHint', { code: MOCK_OTP })}</div>
      </div>

      <div className='border-z-line flex justify-end gap-2 border-t px-5 py-4'>
        <DialogClose asChild>
          <ZButton onClick={onClose}>{t('cancel')}</ZButton>
        </DialogClose>
        <ZButton type='submit' variant='primary' disabled={code.length < OTP_LENGTH || blocked}>
          {t('otp.verify')}
        </ZButton>
      </div>
    </form>
  );
}
