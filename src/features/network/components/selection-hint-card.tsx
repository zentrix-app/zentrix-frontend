'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import {
  ZAvatar,
  ZButton,
  ZCard,
  ZCardBody,
  ZIconTile,
  ZPill,
  zText
} from '@/components/zentrix/primitives';
import { formatAmount } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { buildTraderTradesHref } from '../format';
import type { UnlinkedTrader } from '../types';

interface SelectionHintCardProps {
  // Selected unlinked trader, if any; otherwise nothing is selected
  trader?: UnlinkedTrader;
}

// Right column when the selection has no F1 to show
export function SelectionHintCard({ trader }: SelectionHintCardProps) {
  const t = useTranslations('network.selection');

  if (!trader) {
    return (
      <ZCard span={4} className='self-start' aria-label={t('ariaLabel')}>
        <ZCardBody className='items-center gap-2.5 p-6 py-10 text-center'>
          <ZIconTile tone='pri'>
            <Icons.zUsers size={18} />
          </ZIconTile>
          <div className='text-[15px] font-semibold'>{t('emptyTitle')}</div>
          <p className='text-z-muted m-0 max-w-[260px] text-[12px]'>{t('emptyDescription')}</p>
        </ZCardBody>
      </ZCard>
    );
  }

  return (
    <ZCard span={4} className='self-start' aria-label={t('ariaLabel')}>
      <ZCardBody className='gap-[18px] p-6'>
        <div className='flex items-center gap-3.5'>
          <ZAvatar initials={trader.initials} tone={trader.tone} className='size-12 text-[15px]' />
          <div className='min-w-0'>
            <div className='truncate text-[17px] font-bold'>{trader.name}</div>
            <div className='mt-1 flex flex-wrap items-center gap-1.5'>
              <ZPill tone='warn' className='h-5 px-2 text-[11px]'>
                {t('unlinkedPill')}
              </ZPill>
              <span className={cn(zText.mono, 'text-z-muted text-[11px]')}>{trader.account}</span>
            </div>
          </div>
        </div>
        <div className='grid grid-cols-2 gap-2.5'>
          <div className='bg-z-sunken rounded-[14px] p-3'>
            <div className='text-z-muted text-[11px]'>{t('monthLots')}</div>
            <div className='num text-[17px] font-bold'>{formatAmount(trader.lots)}</div>
          </div>
          <div className='bg-z-primary-soft rounded-[14px] p-3'>
            <div className='text-z-primary-text text-[11px]'>{t('youKeep')}</div>
            <div className='num text-z-primary-text text-[17px] font-bold'>
              {formatAmount(trader.youKeep)}
            </div>
          </div>
        </div>
        <div className='text-z-muted flex gap-2 text-[12px]'>
          <Icons.zInfo size={14} className='mt-px shrink-0' />
          <span>{t('unlinkedDescription', { name: trader.name })}</span>
        </div>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <ZButton onClick={() => toast.success(t('reminded', { name: trader.name }))}>
            <Icons.zSend size={16} />
            {t('remind')}
          </ZButton>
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
