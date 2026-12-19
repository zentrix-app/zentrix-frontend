'use client';

import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import type { ShellReferral } from '@/components/layout/sidebar/shell-referral';
import { ZButton, ZCard, ZCardBody, ZCardHeader, ZKv } from '@/components/zentrix/primitives';
import { useAppAuth } from '@/lib/auth';
import { AccountIdentity, ExchangeValue, LanguageSwitch, ReferralRow } from './account-card-parts';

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
  const { signOut } = useAppAuth();

  return (
    <ZCard aria-label={t('title')}>
      <ZCardHeader title={t('title')} />
      <ZCardBody className='gap-4'>
        <AccountIdentity
          name={persona.name}
          email={persona.email}
          initials={persona.initials}
          avatarTone={persona.avatarTone}
        />
        <div className='text-[13px]'>
          <ZKv label={t('role')} value={roleLabel} />
          <ZKv label={t('exchange')} value={<ExchangeValue {...exchange} />} />
          <ReferralRow referral={persona.referral} />
        </div>
        <LanguageSwitch />
        <ZButton className='w-full' onClick={() => void signOut()}>
          <Icons.logout size={16} /> {t('signOut')}
        </ZButton>
      </ZCardBody>
    </ZCard>
  );
}
