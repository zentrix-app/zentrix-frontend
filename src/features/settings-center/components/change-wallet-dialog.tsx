'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { Icons } from '@/components/icons';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle
} from '@/components/ui/dialog';
import { ZButton, zFieldClass, zText } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';

import { formatCountdown, isBep20Address, truncateHex } from '../utils/format';

interface ChangeWalletDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentAddress: string | null;
  maskedEmail: string;
  onVerified: (address: string) => void;
}

type FlowProps = Omit<ChangeWalletDialogProps, 'open'>;

type AddressError = 'required' | 'format' | 'same';

const OTP_LENGTH = 6;
const OTP_TTL_SECONDS = 15 * 60;
const RESEND_AFTER_SECONDS = 60;
// Spec §5: the code is cancelled after more than 5 wrong entries
const MAX_ATTEMPTS = 6;
// UI-only: the mock accepts this code until the OTP API is wired
const MOCK_OTP = '123456';
const EMPTY_DIGITS: string[] = Array.from({ length: OTP_LENGTH }, () => '');

function addressErrorOf(value: string, current: string | null): AddressError | null {
  if (!value) return 'required';
  if (!isBep20Address(value)) return 'format';
  if (current && value.toLowerCase() === current.toLowerCase()) return 'same';
  return null;
}

export function ChangeWalletDialog({ open, ...props }: ChangeWalletDialogProps) {
  return (
    <Dialog open={open} onOpenChange={props.onOpenChange}>
      <DialogContent className='bg-z-surface border-z-line2 shadow-z-pop gap-0 rounded-2xl p-0 sm:max-w-[420px] [&>button:last-child]:hidden'>
        {/* Content unmounts on close, so every open starts a fresh flow */}
        <WalletFlow {...props} />
      </DialogContent>
    </Dialog>
  );
}

function WalletFlow({ onOpenChange, currentAddress, maskedEmail, onVerified }: FlowProps) {
  const t = useTranslations('settingsCenter.walletDialog');
  const inputId = React.useId();
  const addressRef = React.useRef<HTMLInputElement>(null);
  const digitRefs = React.useRef<(HTMLInputElement | null)[]>([]);

  const [step, setStep] = React.useState<'address' | 'otp'>('address');
  const [draft, setDraft] = React.useState('');
  const [touched, setTouched] = React.useState(false);
  const [address, setAddress] = React.useState('');
  const [digits, setDigits] = React.useState<string[]>(EMPTY_DIGITS);
  const [attempts, setAttempts] = React.useState(0);
  const [wrong, setWrong] = React.useState(false);
  const [sentAt, setSentAt] = React.useState(0);
  const [now, setNow] = React.useState(0);

  const addressError = addressErrorOf(draft.trim(), currentAddress);
  const showAddressError = touched && addressError !== null;

  const elapsed = (now - sentAt) / 1000;
  const remaining = OTP_TTL_SECONDS - elapsed;
  const expired = remaining <= 0;
  const locked = attempts >= MAX_ATTEMPTS;
  const blocked = locked || expired;
  const canResend = blocked || elapsed >= RESEND_AFTER_SECONDS;
  const code = digits.join('');

  React.useEffect(() => {
    if (step !== 'otp') return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [step]);

  React.useEffect(() => {
    if (step === 'otp') digitRefs.current[0]?.focus();
  }, [step, sentAt]);

  function startCode(): void {
    const ts = Date.now();
    setSentAt(ts);
    setNow(ts);
    setDigits(EMPTY_DIGITS);
    setAttempts(0);
    setWrong(false);
  }

  function handleSendCode(): void {
    setTouched(true);
    if (addressError) {
      addressRef.current?.focus();
      return;
    }
    setAddress(draft.trim());
    startCode();
    setStep('otp');
  }

  function handleResend(): void {
    startCode();
    toast(t('otp.resent', { email: maskedEmail }));
  }

  function handleVerify(): void {
    if (code.length < OTP_LENGTH || blocked) return;
    if (code === MOCK_OTP) {
      onVerified(address);
      onOpenChange(false);
      toast.success(t('otp.success'), {
        description: t('otp.successDescription', { address: truncateHex(address) })
      });
      return;
    }
    setAttempts(attempts + 1);
    setWrong(true);
    if (attempts + 1 < MAX_ATTEMPTS) focusDigit(0);
  }

  function focusDigit(index: number): void {
    const el = digitRefs.current[Math.max(0, Math.min(OTP_LENGTH - 1, index))];
    el?.focus();
    el?.select();
  }

  // Fills from `start`, used by paste and one-time-code autofill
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

  function handleSubmit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (step === 'address') handleSendCode();
    else handleVerify();
  }

  let otpMessage: string | null = null;
  if (locked) otpMessage = t('otp.locked', { max: MAX_ATTEMPTS });
  else if (expired) otpMessage = t('otp.expired');
  else if (wrong) otpMessage = t('otp.wrong', { count: MAX_ATTEMPTS - attempts });

  const isOtp = step === 'otp';
  const title = isOtp ? t('otp.title') : currentAddress ? t('changeTitle') : t('addTitle');
  const description = isOtp
    ? t('otp.description', { email: maskedEmail })
    : t('description', { email: maskedEmail });

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className='flex items-start gap-3 px-5 pt-5'>
        <div className='min-w-0 flex-1'>
          <DialogTitle className='m-0 text-[16px] leading-[1.4] font-semibold'>{title}</DialogTitle>
          <DialogDescription className='text-z-muted mt-0.5 text-[13px]'>
            {description}
          </DialogDescription>
        </div>
        <DialogClose
          aria-label={t('close')}
          className='text-z-muted hover:bg-z-hover hover:text-z-fg focus-visible:outline-z-primary inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-[10px] focus-visible:outline-2'
        >
          <Icons.close size={18} />
        </DialogClose>
      </div>

      {isOtp ? (
        <div className='flex flex-col gap-4 p-5'>
          <div>
            <div className='bg-z-sunken border-z-line rounded-xl border px-3.5 py-2.5 font-mono text-[13px] break-all'>
              {address}
            </div>
            <button
              type='button'
              onClick={() => setStep('address')}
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
      ) : (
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
            <input
              id={inputId}
              ref={addressRef}
              value={draft}
              placeholder='0x…'
              autoComplete='off'
              spellCheck={false}
              aria-invalid={showAddressError ? true : undefined}
              aria-describedby={`${inputId}-${showAddressError ? 'error' : 'hint'}`}
              onChange={(event) => setDraft(event.target.value)}
              className={cn(
                zFieldClass,
                'font-mono text-[13px]',
                showAddressError && 'border-z-down'
              )}
            />
            {showAddressError ? (
              <div
                id={`${inputId}-error`}
                role='alert'
                className='text-z-down-text mt-2 text-[12px]'
              >
                {t(`errors.${addressError}`)}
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
      )}

      <div className='border-z-line flex justify-end gap-2 border-t px-5 py-4'>
        <DialogClose asChild>
          <ZButton>{t('cancel')}</ZButton>
        </DialogClose>
        {isOtp ? (
          <ZButton type='submit' variant='primary' disabled={code.length < OTP_LENGTH || blocked}>
            {t('otp.verify')}
          </ZButton>
        ) : (
          <ZButton type='submit' variant='primary'>
            <Icons.mail size={16} /> {t('sendCode')}
          </ZButton>
        )}
      </div>
    </form>
  );
}
