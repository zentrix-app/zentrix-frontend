import * as React from 'react';
import { useTranslations } from 'next-intl';
import { zFieldClass } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import { OTP_LENGTH } from '../constants';

export type OtpDigitRefs = React.RefObject<(HTMLInputElement | null)[]>;

export function focusOtpDigit(refs: OtpDigitRefs, index: number): void {
  const el = refs.current[Math.max(0, Math.min(OTP_LENGTH - 1, index))];
  el?.focus();
  el?.select();
}

interface OtpDigitInputsProps {
  digits: string[];
  refs: OtpDigitRefs;
  invalid: boolean;
  disabled: boolean;
  describedBy?: string;
  onDigitsChange: (next: string[]) => void;
}

export function OtpDigitInputs({
  digits,
  refs,
  invalid,
  disabled,
  describedBy,
  onDigitsChange
}: OtpDigitInputsProps) {
  const t = useTranslations('settingsCenter.walletDialog');

  function fillDigits(start: number, chars: string): void {
    const next = [...digits];
    const usable = chars.slice(0, OTP_LENGTH - start);
    usable.split('').forEach((char, offset) => {
      next[start + offset] = char;
    });
    onDigitsChange(next);
    focusOtpDigit(refs, start + usable.length);
  }

  function handleChange(index: number, value: string): void {
    const chars = value.replace(/\D/g, '');
    if (chars.length > 2) {
      fillDigits(index, chars);
      return;
    }
    const next = [...digits];
    next[index] = chars.slice(-1);
    onDigitsChange(next);
    if (next[index] && index < OTP_LENGTH - 1) focusOtpDigit(refs, index + 1);
  }

  function handleKeyDown(index: number, event: React.KeyboardEvent<HTMLInputElement>): void {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      event.preventDefault();
      const next = [...digits];
      next[index - 1] = '';
      onDigitsChange(next);
      focusOtpDigit(refs, index - 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focusOtpDigit(refs, index - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      focusOtpDigit(refs, index + 1);
    }
  }

  function handlePaste(event: React.ClipboardEvent<HTMLInputElement>): void {
    event.preventDefault();
    const chars = event.clipboardData.getData('text').replace(/\D/g, '');
    if (chars) fillDigits(0, chars);
  }

  return (
    <div className='flex justify-between gap-2'>
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            refs.current[index] = el;
          }}
          value={digit}
          inputMode='numeric'
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          aria-label={t('otp.digit', { index: index + 1 })}
          aria-invalid={invalid ? true : undefined}
          aria-describedby={describedBy}
          disabled={disabled}
          onChange={(event) => handleChange(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={handlePaste}
          onFocus={(event) => event.target.select()}
          className={cn(
            zFieldClass,
            'num h-12 w-full min-w-0 px-0 text-center text-[20px] pointer-coarse:text-[20px] font-bold',
            invalid && 'border-z-down',
            'disabled:cursor-not-allowed disabled:opacity-60'
          )}
        />
      ))}
    </div>
  );
}
