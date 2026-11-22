import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { AutoCount } from '@/components/zentrix/motion';

import { Icons } from '@/components/icons';
import {
  ZBar,
  ZButton,
  ZCard,
  ZCardBody,
  ZCardHeader,
  ZDot,
  ZKv,
  ZPill,
  zText
} from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import type { WalletSummary } from '../types';

interface WalletCardProps {
  data: WalletSummary;
  // Disables withdrawal and explains why (e.g. negative balance)
  blockedReason?: string;
}

export async function WalletCard({ data, blockedReason }: WalletCardProps) {
  const t = await getTranslations('home.wallet');
  const { pending } = data;
  const negative = data.balance < 0;

  return (
    <ZCard span={4} aria-label={t('title')} className='min-h-[394px]'>
      <ZCardHeader title={t('title')} action={<ZPill tone='neu'>{data.network}</ZPill>} />
      <ZCardBody className='gap-[18px]'>
        <div>
          <div className={zText.eyebrow}>{t('available')}</div>
          <div className={cn(zText.mid, 'mt-1 text-[34px]', negative && 'text-z-down-text')}>
            <AutoCount text={negative ? formatSigned(data.balance) : formatAmount(data.balance)} />{' '}
            <span className={zText.unit}>{data.currency}</span>
          </div>
        </div>
        {pending && (
          <div className='border-z-line bg-z-sunken rounded-[14px] border p-3.5'>
            <div className='flex items-center justify-between gap-2'>
              <span className='flex items-center gap-2 text-[13px] font-semibold'>
                <ZDot className='text-z-info' />
                {t('pending', { amount: formatAmount(pending.amount), asset: pending.asset })}
              </span>
              <span className='text-z-muted num text-[11px]'>
                {t('blocks', { done: pending.confirmations, total: pending.requiredConfirmations })}
              </span>
            </div>
            <ZBar
              value={Math.round((pending.confirmations / pending.requiredConfirmations) * 100)}
              color='var(--z-info)'
              className='mt-2.5'
            />
            <div className='text-z-muted mt-2 text-[11px]'>
              {t('eta', { id: pending.id, seconds: pending.etaSeconds })}
            </div>
          </div>
        )}
        <div>
          <ZKv label={t('processing')} value={formatAmount(data.processing)} />
          <ZKv label={t('withdrawnTotal')} value={formatAmount(data.withdrawnTotal)} />
        </div>
        <div className='mt-auto flex flex-col gap-2'>
          <div className='flex gap-2.5'>
            {blockedReason ? (
              <ZButton
                variant='primary'
                size='lg'
                className='flex-1'
                disabled
                aria-describedby='wallet-blocked-reason'
              >
                <Icons.zSend size={16} />
                {t('withdraw')}
              </ZButton>
            ) : (
              <ZButton asChild variant='primary' size='lg' className='flex-1'>
                <Link href={ROUTES.DASHBOARD.WALLET}>
                  <Icons.zSend size={16} />
                  {t('withdraw')}
                </Link>
              </ZButton>
            )}
            <ZButton asChild size='lg' className='w-12 p-0'>
              <Link href={ROUTES.DASHBOARD.WALLET} aria-label={t('historyAria')}>
                <Icons.zClock size={18} />
              </Link>
            </ZButton>
          </div>
          {blockedReason && (
            <p id='wallet-blocked-reason' className='text-z-down-text m-0 text-[12px]'>
              {blockedReason}
            </p>
          )}
        </div>
      </ZCardBody>
    </ZCard>
  );
}
