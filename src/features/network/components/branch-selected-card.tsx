'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZAvatar, ZCard, ZCardBody, ZPill, zText } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import { buildTraderTradesHref, formatMetric } from '../format';
import type { BranchTrader } from '../types';
import { NotSignedIn } from './not-signed-in';
import { TOUCH_TARGET } from '@/lib/touch-target';

interface BranchSelectedCardProps {
  trader: BranchTrader;
  // Omitted in the dialog, which has its own title and close button
  onClose?: () => void;
}

interface TileProps {
  label: string;
  value: number | null;
  highlight?: boolean;
}

function Tile({ label, value, highlight }: TileProps) {
  return (
    <div className={cn('rounded-xl px-3 py-2.5', highlight ? 'bg-z-primary-soft' : 'bg-z-sunken')}>
      <div className={cn('text-[11px]', highlight ? 'text-z-primary-text' : 'text-z-muted')}>
        {label}
      </div>
      <div className={cn('num text-[15px] font-bold', highlight && 'text-z-primary-text')}>
        {formatMetric(value)}
      </div>
    </div>
  );
}

// Compact summary of the F2 picked in the branch tree
export function BranchSelectedCard({ trader, onClose }: BranchSelectedCardProps) {
  const t = useTranslations('network.branch.selected');

  return (
    <ZCard aria-label={t('ariaLabel', { name: trader.name })}>
      <ZCardBody className='gap-4 p-6 max-[700px]:p-4'>
        {onClose && (
          <div className='flex items-center justify-between gap-3'>
            <span className={cn(zText.label, 'm-0')}>{t('title')}</span>
            <button
              type='button'
              aria-label={t('close')}
              onClick={onClose}
              className={cn(
                TOUCH_TARGET,
                'text-z-muted hover:bg-z-hover hover:text-z-fg focus-visible:outline-z-primary -my-1 -mr-1.5 inline-flex size-7 cursor-pointer items-center justify-center rounded-lg focus-visible:outline-2'
              )}
            >
              <Icons.close size={14} />
            </button>
          </div>
        )}
        <div className='flex items-center gap-3'>
          <ZAvatar initials={trader.initials} tone={trader.tone} className='size-10 text-[13px]' />
          <div className='min-w-0 flex-1'>
            <div className='flex min-w-0 items-center gap-1.5'>
              <span className='truncate text-[15px] font-bold'>{trader.name}</span>
              {trader.isNew && (
                <ZPill tone='info' className='h-5 shrink-0 px-2 text-[11px]'>
                  {t('new')}
                </ZPill>
              )}
            </div>
            <div className='text-z-muted truncate text-[11px]'>{trader.email}</div>
            <div className='text-z-muted truncate text-[11px]'>
              {t.rich('account', {
                account: trader.account,
                mono: (chunks) => <span className='font-mono'>{chunks}</span>
              })}
            </div>
            {!trader.signedIn && <NotSignedIn />}
          </div>
        </div>
        <div className='grid grid-cols-2 gap-2'>
          <Tile label={t('lots')} value={trader.lots} />
          <Tile label={t('branchReceived')} value={trader.branchReceived} />
          <Tile label={t('traderReceived')} value={trader.traderReceived} />
          <Tile label={t('youKeep')} value={trader.youKeep} highlight />
        </div>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          {trader.hasTrades ? (
            <ZPill tone='up' dot className='h-5 text-[11px]'>
              {t('active')}
            </ZPill>
          ) : (
            <ZPill tone='neu' dot className='h-5 text-[11px]'>
              {t('idle')}
            </ZPill>
          )}
          <Link
            href={buildTraderTradesHref(trader.id)}
            className={cn(zText.link, 'inline-flex items-center gap-1 text-[12px] font-semibold')}
          >
            {t('viewTrades')}
            <Icons.arrowRight size={14} />
          </Link>
        </div>
      </ZCardBody>
    </ZCard>
  );
}
