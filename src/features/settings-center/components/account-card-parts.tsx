import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import type { ShellReferral } from '@/components/layout/sidebar/shell-referral';
import { ZAvatar, ZKv, ZSegmented, zText } from '@/components/zentrix/primitives';
import { localeLabels, locales, type Locale } from '@/i18n/config';
import { ROUTES } from '@/config/routes';
import { cn } from '@/lib/utils';
import { useCopyCode, useLocaleSwitch } from './use-account-actions';

const T_NAMESPACE = 'settingsCenter.account';
const CODE_CLASS = cn(zText.mono, 'font-bold tracking-[0.04em]');

interface AccountIdentityProps {
  name: string;
  email: string;
  initials: string;
  avatarTone: 1 | 2 | 3 | 4 | 5;
}

export function AccountIdentity({ name, email, initials, avatarTone }: AccountIdentityProps) {
  return (
    <div className='flex items-center gap-3'>
      <ZAvatar initials={initials} tone={avatarTone} />
      <div className='min-w-0'>
        <div className='truncate text-[14px] font-semibold'>{name}</div>
        <div className='text-z-muted truncate text-[12px]'>{email}</div>
      </div>
    </div>
  );
}

export function ExchangeValue({ name, initial }: { name: string; initial: string }) {
  return (
    <span className='inline-flex items-center gap-2'>
      <span
        aria-hidden='true'
        className='bg-z-exchange text-z-on-exchange inline-flex size-5 items-center justify-center rounded-md text-[11px] font-bold'
      >
        {initial}
      </span>
      {name}
    </span>
  );
}

function OwnReferralRow({ code }: { code: string }) {
  const t = useTranslations(T_NAMESPACE);
  const copyCode = useCopyCode();
  return (
    <ZKv
      label={t('referralCode')}
      value={
        <span className='inline-flex items-center gap-1.5'>
          <span className={CODE_CLASS}>{code}</span>
          <button
            type='button'
            aria-label={t('copy', { code })}
            onClick={() => copyCode(code)}
            className='text-z-muted hover:bg-z-hover hover:text-z-fg focus-visible:outline-z-primary inline-flex size-7 cursor-pointer items-center justify-center rounded-lg focus-visible:outline-2'
          >
            <Icons.zCopy size={14} />
          </button>
        </span>
      }
      className='items-center py-1.5'
    />
  );
}

function UnlinkedReferralRow() {
  const t = useTranslations(T_NAMESPACE);
  return (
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

export function ReferralRow({ referral }: { referral: ShellReferral }) {
  const t = useTranslations(T_NAMESPACE);
  if (referral.kind === 'own') return <OwnReferralRow code={referral.code} />;
  if (referral.kind === 'unlinked') return <UnlinkedReferralRow />;
  // Code or link status not known yet: show nothing rather than a placeholder
  if (referral.kind === 'none') return null;
  return <ZKv label={t('agent')} value={<span className={CODE_CLASS}>{referral.code}</span>} />;
}

const LOCALE_OPTIONS = locales.map((value) => ({ value, label: localeLabels[value].label }));

export function LanguageSwitch() {
  const t = useTranslations(T_NAMESPACE);
  const { locale, isPending, switchLocale } = useLocaleSwitch();
  return (
    <div>
      <div className={cn(zText.label, 'mb-1.5')}>{t('language')}</div>
      <ZSegmented<Locale>
        value={locale}
        onValueChange={switchLocale}
        options={LOCALE_OPTIONS}
        ariaLabel={t('language')}
        className='flex w-full [&>button]:flex-1 [&>button]:px-2'
      />
      {isPending && (
        <div role='status' className='text-z-muted mt-1.5 text-[12px]'>
          {t('languageSwitching')}
        </div>
      )}
    </div>
  );
}
