'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { Icons } from '@/components/icons';
import {
  ZButton,
  ZCard,
  ZCardBody,
  ZCardHeader,
  ZPill,
  zFieldClass,
  zText
} from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import { useAppForm } from '@/components/ui/tanstack-form';

// UI-only lookup until the link API exists: master IB code vs a valid F1 code
const MASTER_CODES = new Set(['MINH888']);
const AGENT_CODES = new Set(['LAN2025']);

type LinkError = 'empty' | 'master' | 'notFound';

const ERROR_KEY: Record<LinkError, string> = {
  empty: 'errorEmpty',
  master: 'errorMaster',
  notFound: 'errorNotFound'
};

const RULES = ['rule1', 'rule2', 'rule3'] as const;

function validate(code: string): LinkError | null {
  if (!code) return 'empty';
  if (MASTER_CODES.has(code)) return 'master';
  if (!AGENT_CODES.has(code)) return 'notFound';
  return null;
}

export function LinkAgentCard() {
  const t = useTranslations('home.link');
  const [error, setError] = React.useState<LinkError | null>(null);
  const inputId = React.useId();
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;

  const form = useAppForm({
    defaultValues: {
      referralCode: ''
    },
    onSubmit: async ({ value }) => {
      const code = value.referralCode.trim().toUpperCase();
      const nextError = validate(code);
      setError(nextError);
      if (nextError) return;
      toast.success(t('success', { code }), { description: t('successDesc') });
      form.reset();
    }
  });

  return (
    <ZCard id='link-agent' span={8} tint aria-label={t('title')} className='scroll-mt-24'>
      <ZCardHeader
        title={t('title')}
        action={
          <ZPill tone='warn' dot>
            {t('status')}
          </ZPill>
        }
      />
      <ZCardBody className='gap-5'>
        <p className='text-z-text2 m-0 text-[13px]'>{t('description')}</p>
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
                    if (error) setError(null);
                  }}
                  onBlur={field.handleBlur}
                  placeholder={t('placeholder')}
                  autoComplete='off'
                  autoCapitalize='characters'
                  spellCheck={false}
                  maxLength={32}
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
            <ZButton type='submit' variant='primary' size='lg' className='px-6'>
              <Icons.zLink size={16} />
              {t('submit')}
            </ZButton>
          </div>
          {error && (
            <div id={errorId} role='alert' className='text-z-down-text mt-2 text-[12px]'>
              {t(ERROR_KEY[error])}
            </div>
          )}
          <div id={hintId} className='text-z-muted mt-2 text-[12px]'>
            {t('hint')}
          </div>
        </form>
        <ol className='m-0 list-none p-0' aria-label={t('rulesAria')}>
          {RULES.map((rule, i) => (
            <li
              key={rule}
              className='border-z-line-soft flex items-start gap-2.5 border-t py-2.5 text-[13px]'
            >
              <span
                className='bg-z-surface2 text-z-muted mt-px inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold'
                aria-hidden='true'
              >
                {i + 1}
              </span>
              <span className='text-z-text2'>{t(rule)}</span>
            </li>
          ))}
        </ol>
      </ZCardBody>
    </ZCard>
  );
}
