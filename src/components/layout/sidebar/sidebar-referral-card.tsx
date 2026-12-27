'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { ZButton } from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { useCopyText } from '@/hooks/use-copy-text';
import { cn } from '@/lib/utils';

import type { ShellReferral } from './shell-referral';

const CARD_BASE = 'rounded-xl border p-3 max-[900px]:hidden';
const LABEL_CLASS = 'text-z-muted text-[10px] font-semibold tracking-[0.04em] uppercase';
const CODE_CLASS = 'font-mono text-[15px] font-bold tracking-[0.05em] text-z-fg';

function OwnReferralCard({ referral }: { referral: Extract<ShellReferral, { kind: 'own' }> }) {
  const t = useTranslations('portal');
  const copyText = useCopyText();

  return (
    <div className={cn(CARD_BASE, 'border-z-primary-line bg-z-primary-softer border-dashed')}>
      <div className={LABEL_CLASS}>{t('referral.title')}</div>
      <div className='mt-1.5 flex items-center justify-between gap-2'>
        <span className={cn(CODE_CLASS, 'min-w-0 truncate select-all')}>{referral.code}</span>
        <ZButton
          variant='soft'
          size='sm'
          className='h-7 shrink-0 px-2.5 text-[11.5px]'
          aria-label={t('referral.copyAria')}
          onClick={() => void copyText(referral.code, t('referral.copied'))}
        >
          <Icons.zCopy size={13} />
          {t('referral.copy')}
        </ZButton>
      </div>
      <p className='text-z-muted m-0 mt-2 text-[11px] leading-[1.45]'>
        {referral.audience === 'f1' ? t('referral.hintF1') : t('referral.hintF2')}
      </p>
    </div>
  );
}

function LinkedReferralCard({
  referral
}: {
  referral: Extract<ShellReferral, { kind: 'linked' }>;
}) {
  const t = useTranslations('portal');
  return (
    <div className={cn(CARD_BASE, 'border-z-line bg-z-sunken')}>
      <div className='flex items-center justify-between gap-2'>
        <div className='min-w-0'>
          <div className={LABEL_CLASS}>{t('agent.linkedTitle')}</div>
          <div className={CODE_CLASS}>{referral.code}</div>
        </div>
        <Icons.zShieldCheck size={18} className='text-z-up shrink-0' />
      </div>
      <div className='text-z-muted mt-1 text-[10.5px]'>
        {t('agent.linkedSince', { since: referral.since })}
      </div>
    </div>
  );
}

function UnlinkedReferralCard() {
  const t = useTranslations('portal');
  return (
    <div className={cn(CARD_BASE, 'border-z-warn bg-z-warn-soft border-dashed')}>
      <div className='flex items-center justify-between gap-2'>
        <div className='text-z-warn-text text-[10px] font-semibold tracking-[0.04em] uppercase'>
          {t('agent.unlinkedTitle')}
        </div>
      </div>
      <div className='text-z-text2 mt-1 text-[10.5px]'>{t('agent.unlinkedHint')}</div>
      <ZButton asChild variant='soft' size='sm' className='mt-2 h-7 w-full text-xs'>
        <Link href={`${ROUTES.DASHBOARD.TRADES}#link-agent`}>
          <Icons.zLink size={13} /> {t('agent.unlinkedCta')}
        </Link>
      </ZButton>
    </div>
  );
}

export function SidebarReferralCard({ referral }: { referral: ShellReferral }) {
  if (referral.kind === 'own') return <OwnReferralCard referral={referral} />;
  if (referral.kind === 'linked') return <LinkedReferralCard referral={referral} />;
  if (referral.kind === 'unlinked') return <UnlinkedReferralCard />;
  return null;
}
