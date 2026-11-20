'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import {
  ZButton,
  ZCard,
  ZCardBody,
  ZCardHeader,
  ZIconTile,
  ZKv,
  ZPill
} from '@/components/zentrix/primitives';

import type { PayoutWallet } from '../api/types';
import dynamic from 'next/dynamic';

const ChangeWalletDialog = dynamic(
  () => import('./change-wallet-dialog').then((mod) => mod.ChangeWalletDialog),
  { ssr: false }
);

interface PayoutWalletCardProps {
  wallet: PayoutWallet | null;
  maskedEmail: string;
}

export function PayoutWalletCard({ wallet, maskedEmail }: PayoutWalletCardProps) {
  const t = useTranslations('settingsCenter.wallet');
  const [open, setOpen] = React.useState(false);
  // UI-only: a verified address replaces the mock one locally
  const [current, setCurrent] = React.useState<PayoutWallet | null>(wallet);

  return (
    <ZCard aria-label={t('title')}>
      <ZCardHeader
        title={t('title')}
        action={
          current?.verified ? (
            <ZPill tone='up'>
              <Icons.zShieldCheck size={13} strokeWidth={2.2} /> {t('verified')}
            </ZPill>
          ) : null
        }
      />
      <ZCardBody className='gap-4'>
        {current ? (
          <>
            <div className='border-z-line bg-z-sunken rounded-[14px] border px-3.5 py-3'>
              <div className='text-z-muted text-[11px]'>{t('network')}</div>
              <div className='mt-1 font-mono text-[13px] font-semibold break-all'>
                {current.address}
              </div>
            </div>
            <ZKv label={t('otpEmail')} value={maskedEmail} className='py-0 text-[13px]' />
            <ZButton className='w-full' onClick={() => setOpen(true)}>
              <Icons.zWallet size={16} /> {t('change')}
            </ZButton>
          </>
        ) : (
          <>
            <div className='border-z-line bg-z-sunken flex flex-col items-center gap-2 rounded-[14px] border border-dashed px-4 py-6 text-center'>
              <ZIconTile tone='neu'>
                <Icons.zWallet size={18} />
              </ZIconTile>
              <span className='text-[13px] font-semibold'>{t('emptyTitle')}</span>
              <span className='text-z-muted text-[12px]'>{t('emptyDescription')}</span>
            </div>
            <ZButton variant='primary' className='w-full' onClick={() => setOpen(true)}>
              <Icons.add size={16} /> {t('add')}
            </ZButton>
          </>
        )}
      </ZCardBody>
      <ChangeWalletDialog
        open={open}
        onOpenChange={setOpen}
        currentAddress={current?.address ?? null}
        maskedEmail={maskedEmail}
        onVerified={(address) => setCurrent({ address, verified: true })}
      />
    </ZCard>
  );
}
