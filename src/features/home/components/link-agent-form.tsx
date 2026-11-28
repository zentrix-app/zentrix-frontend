'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { ZButton, zFieldClass, zText } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import { LINK_ERROR_KEY } from '../link-referral';
import { useLinkAgentForm } from './use-link-agent-form';

const REFERRAL_CODE_MAX_LENGTH = 32;

export function LinkAgentForm() {
  const t = useTranslations('home.link');
  const { form, error, clearError, isPending } = useLinkAgentForm();
  const inputId = React.useId();
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        form.handleSubmit();
      }}
    >
      <label htmlFor={inputId} className={zText.label}>
        {t('label')}
      </label>
      <div className='flex gap-2.5 max-[520px]:flex-col'>
        <form.AppField name='referralCode'>
          {(field) => (
            <input
              id={inputId}
              name='referralCode'
              value={field.state.value}
              onChange={(e) => {
                field.handleChange(e.target.value);
                if (error) clearError();
              }}
              onBlur={field.handleBlur}
              placeholder={t('placeholder')}
              autoComplete='off'
              autoCapitalize='characters'
              spellCheck={false}
              maxLength={REFERRAL_CODE_MAX_LENGTH}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${errorId} ${hintId}` : hintId}
              className={cn(
                zFieldClass,
                'h-12 flex-1 font-mono text-[16px] tracking-[0.06em] uppercase placeholder:tracking-normal placeholder:normal-case',
                error && 'border-z-down'
              )}
            />
          )}
        </form.AppField>
        <ZButton type='submit' variant='primary' size='lg' className='px-6' disabled={isPending}>
          {isPending ? (
            <Icons.spinner className='size-4 animate-spin' />
          ) : (
            <Icons.zLink size={16} />
          )}
          {t('submit')}
        </ZButton>
      </div>
      {error && (
        <div id={errorId} role='alert' className='text-z-down-text mt-2 text-[12px]'>
          {t(LINK_ERROR_KEY[error])}
        </div>
      )}
      <div id={hintId} className='text-z-muted mt-2 text-[12px]'>
        {t('hint')}
      </div>
    </form>
  );
}
