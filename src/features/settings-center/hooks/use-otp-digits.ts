'use client';

import * as React from 'react';
import { SETTINGS_CONSTANTS } from '../constants';

const { OTP_LENGTH } = SETTINGS_CONSTANTS;
const EMPTY_DIGITS: string[] = Array.from({ length: OTP_LENGTH }, () => '');

// Segmented OTP input state: typing, paste, arrow/backspace navigation
export function useOtpDigits(onEdit: () => void) {
  const digitRefs = React.useRef<(HTMLInputElement | null)[]>([]);
  const [digits, setDigits] = React.useState<string[]>(EMPTY_DIGITS);

  React.useEffect(() => {
    digitRefs.current[0]?.focus();
  }, []);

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
    onEdit();
    focusDigit(start + usable.length);
  }

  function handleChange(index: number, value: string): void {
    const chars = value.replace(/\D/g, '');
    if (chars.length > 2) {
      fillDigits(index, chars);
      return;
    }
    const next = [...digits];
    next[index] = chars.slice(-1);
    setDigits(next);
    onEdit();
    if (next[index] && index < OTP_LENGTH - 1) focusDigit(index + 1);
  }

  function handleKeyDown(index: number, event: React.KeyboardEvent<HTMLInputElement>): void {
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

  function handlePaste(event: React.ClipboardEvent<HTMLInputElement>): void {
    event.preventDefault();
    const chars = event.clipboardData.getData('text').replace(/\D/g, '');
    if (chars) fillDigits(0, chars);
  }

  function reset(): void {
    setDigits(EMPTY_DIGITS);
    focusDigit(0);
  }

  return {
    digits,
    code: digits.join(''),
    digitRefs,
    focusDigit,
    handleChange,
    handleKeyDown,
    handlePaste,
    reset
  };
}
