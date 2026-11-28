'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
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
import { useAuthContext } from '@/lib/auth/auth-context';
import { useLinkReferral } from '@/features/network/queries';
import {
  LINK_ERROR_KEY,
  LinkReferralErrorEnum,
  mapLinkReferralError,
  normalizeReferralCode,
  syncProfileAfterLink
} from '../link-referral';
import { homeKeys } from '../queries';

const RULES = ['rule1', 'rule2', 'rule3'] as const;

interface LinkAgentCardProps {
  tenantId?: string;
  tenantUserId?: string;
}

export function LinkAgentCard({ tenantId, tenantUserId }: LinkAgentCardProps) {
  const t = useTranslations('home.link');
  const queryClient = useQueryClient();
  const router = useRouter();
  const { refreshUser } = useAuthContext();
  const linkReferral = useLinkReferral();
  const [error, setError] = React.useState<LinkReferralErrorEnum | null>(null);
  const inputId = React.useId();
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;

  const form = useAppForm({
    defaultValues: {
      referralCode: ''
    },
    onSubmit: async ({ value }) => {
      const code = normalizeReferralCode(value.referralCode);
      if (!code) return setError(LinkReferralErrorEnum.EMPTY);
      if (!tenantId || !tenantUserId) return setError(LinkReferralErrorEnum.GENERIC);
      setError(null);
      try {
        await linkReferral.mutateAsync({
          tenantId,
          tenantUserId,
          referralCode: code
        });
      } catch (err) {
        setError(mapLinkReferralError(err));
        return;
      }
      toast.success(t('success', { code }), { description: t('successDesc') });
      form.reset();
      void queryClient.invalidateQueries({ queryKey: homeKeys.all });
      await syncProfileAfterLink({ refreshUser, refreshRoute: () => router.refresh() });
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
            <ZButton
              type='submit'
              variant='primary'
              size='lg'
              className='px-6'
              disabled={linkReferral.isPending}
              aria-busy={linkReferral.isPending || undefined}
            >
              <Icons.zLink size={16} />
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
