'use client';

import type * as React from 'react';
import { useTranslations } from 'next-intl';

import { ZButton, zFieldClass, zText } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';

import { WITHDRAW_AMOUNT_ID, WITHDRAW_FORM_PRESETS } from '../constants';

interface WithdrawAmountFieldProps {
  raw: string;
  error: string | null;
  locked: boolean;
  // Per-request limit note under the field
  hint?: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBlur: () => void;
  onPreset: (percent: number) => void;
  onMax: () => void;
}

export function WithdrawAmountField({
  raw,
  error,
  locked,
  hint,
  onChange,
  onBlur,
  onPreset,
  onMax
}: WithdrawAmountFieldProps) {
  const t = useTranslations('walletCenter.form');
  const hintId = hint ? 'withdraw-amount-limit' : undefined;
  const describedBy = error
    ? ['withdraw-amount-error', hintId].filter(Boolean).join(' ')
    : locked
      ? 'withdraw-lock'
      : hintId;

  return (
    <div>
      <label className={zText.label} htmlFor={WITHDRAW_AMOUNT_ID}>
        {t('amount')}
      </label>
      <div className='relative'>
        <input
          id={WITHDRAW_AMOUNT_ID}
          className={cn(
            zFieldClass,
            'num h-16 pr-20 text-[28px] pointer-coarse:text-[28px] font-bold tracking-[-0.01em]',
            error && 'border-z-down',
            'disabled:cursor-not-allowed disabled:opacity-60'
          )}
          value={raw}
          placeholder='0.00'
          disabled={locked}
          inputMode='decimal'
          autoComplete='off'
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onChange={onChange}
          onBlur={onBlur}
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
            onClick={() => onPreset(percent)}
          >
            {percent}%
          </ZButton>
        ))}
        <ZButton size='sm' variant='soft' className='flex-1' disabled={locked} onClick={onMax}>
          {t('max')}
        </ZButton>
      </div>
      {error && (
        <div id='withdraw-amount-error' role='alert' className='text-z-down-text mt-2 text-[12px]'>
          {error}
        </div>
      )}
      {hint && (
        <div id={hintId} className='text-z-muted mt-2 text-[12px]'>
          {hint}
        </div>
      )}
    </div>
  );
}
