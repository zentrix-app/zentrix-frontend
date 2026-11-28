'use client';

import * as React from 'react';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { Icons } from '@/components/icons';
import {
  ZAvatar,
  ZButton,
  ZCard,
  ZCardBody,
  ZCardHeader,
  ZKv,
  ZSegmented,
  zText
} from '@/components/zentrix/primitives';
import { COOKIE_NAME, localeLabels, locales, type Locale } from '@/i18n/config';
import { ROUTES } from '@/config/routes';
import { useAppAuth } from '@/lib/auth';
import { cn } from '@/lib/utils';
import type { ShellReferral } from '@/components/layout/resolve-referral';

export interface UserAccountProfile {
  name: string;
  email: string;
  initials: string;
  avatarTone: 1 | 2 | 3 | 4 | 5;
  tier: string;
  referral: ShellReferral;
}

interface AccountCardProps {
  persona: UserAccountProfile;
  roleLabel: string;
  exchange: { name: string; initial: string };
}

export function AccountCard({ persona, roleLabel, exchange }: AccountCardProps) {
  const t = useTranslations('settingsCenter.account');
  const router = useRouter();
  const locale = useLocale() as Locale;
  const [isPending, startTransition] = React.useTransition();
  const { signOut } = useAppAuth();
  const { referral } = persona;

  function handleLocale(next: Locale): void {
    if (next === locale) return;
    document.cookie = `${COOKIE_NAME}=${next}; path=/; max-age=31536000; SameSite=Lax`;
    startTransition(() => router.refresh());
  }

  async function handleCopy(code: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(t('copied', { code }));
    } catch {
      toast.error(t('copyFailed'));
    }
  }

  // Stays empty for kind 'none' (code or link status not known)
  let referralRow: ReactNode = null;
  if (referral.kind === 'own') {
    referralRow = (
      <ZKv
        label={t('referralCode')}
        value={
          <span className='inline-flex items-center gap-1.5'>
            <span className={cn(zText.mono, 'font-bold tracking-[0.04em]')}>{referral.code}</span>
            <button
              type='button'
              aria-label={t('copy', { code: referral.code })}
              onClick={() => handleCopy(referral.code)}
              className='text-z-muted hover:bg-z-hover hover:text-z-fg focus-visible:outline-z-primary inline-flex size-7 cursor-pointer items-center justify-center rounded-lg focus-visible:outline-2'
            >
              <Icons.zCopy size={14} />
            </button>
          </span>
        }
        className='items-center py-1.5'
      />
    );
  } else if (referral.kind === 'linked') {
    referralRow = (
      <ZKv
        label={t('agent')}
        value={
          <span className={cn(zText.mono, 'font-bold tracking-[0.04em]')}>{referral.code}</span>
        }
      />
    );
  } else if (referral.kind === 'unlinked') {
    referralRow = (
      <ZKv
        label={t('agent')}
        value={
          <span className='text-right'>
            <span className='text-z-muted'>{t('unlinked')}</span>
            {' · '}
            <Link
              href={`${ROUTES.DASHBOARD.OVERVIEW}#link-agent`}
              className={cn(zText.link, 'font-semibold')}
            >
              {t('linkAgent')}
            </Link>
          </span>
        }
      />
    );
  }

  return (
    <ZCard aria-label={t('title')}>
      <ZCardHeader title={t('title')} />
      <ZCardBody className='gap-4'>
        <div className='flex items-center gap-3'>
          <ZAvatar initials={persona.initials} tone={persona.avatarTone} />
          <div className='min-w-0'>
            <div className='truncate text-[14px] font-semibold'>{persona.name}</div>
            <div className='text-z-muted truncate text-[12px]'>{persona.email}</div>
          </div>
        </div>
        <div className='text-[13px]'>
          <ZKv label={t('role')} value={roleLabel} />
          <ZKv
            label={t('exchange')}
            value={
              <span className='inline-flex items-center gap-2'>
                <span
                  aria-hidden='true'
                  className='bg-z-exchange text-z-on-exchange inline-flex size-5 items-center justify-center rounded-md text-[11px] font-bold'
                >
                  {exchange.initial}
                </span>
                {exchange.name}
              </span>
            }
          />
          {referralRow}
        </div>
        <div>
          <div className={cn(zText.label, 'mb-1.5')}>{t('language')}</div>
          <ZSegmented
            value={locale}
            onValueChange={handleLocale}
            options={locales.map((value) => ({ value, label: localeLabels[value].label }))}
            ariaLabel={t('language')}
            className='flex w-full [&>button]:flex-1 [&>button]:px-2'
          />
          {isPending && (
            <div role='status' className='text-z-muted mt-1.5 text-[12px]'>
              {t('languageSwitching')}
            </div>
          )}
        </div>
        <ZButton className='w-full' onClick={() => void signOut()}>
          <Icons.logout size={16} /> {t('signOut')}
        </ZButton>
      </ZCardBody>
    </ZCard>
  );
}
