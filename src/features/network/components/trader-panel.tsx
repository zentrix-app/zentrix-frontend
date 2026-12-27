'use client';

import * as React from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ZAvatar, ZPill, zText } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import { buildTraderTradesHref, formatMetric } from '../format';
import type { F1Agent } from '../types';
import { NotSignedIn } from './not-signed-in';

const ROW_COLS =
  'grid grid-cols-[minmax(0,1fr)_72px_90px] gap-3 max-[700px]:grid-cols-[minmax(0,1fr)_48px_72px]';
// Rows shown before "view all"
const PANEL_ROWS = 6;

interface TraderPanelProps {
  agent: F1Agent;
}

export function TraderPanel({ agent }: TraderPanelProps) {
  const t = useTranslations('network.traders');
  const [showAll, setShowAll] = React.useState(false);
  const rows = showAll ? agent.traders : agent.traders.slice(0, PANEL_ROWS);

  return (
    <div className='border-z-primary-line bg-z-primary-softer rounded-2xl border p-2'>
      <div className='px-3 pt-1.5 pb-2.5 text-[13px] font-semibold'>
        {t('title', { count: agent.traderCount, name: agent.name })}
      </div>
      <div className={cn(ROW_COLS, 'text-z-muted px-3 pb-1.5 text-[11px]')}>
        <span>{t('trader')}</span>
        <span className='text-right'>{t('lot')}</span>
        <span className='text-right'>{t('youKeep')}</span>
      </div>
      {rows.map((tr) => (
        <Link
          key={tr.id}
          href={buildTraderTradesHref(tr.id)}
          className={cn(
            ROW_COLS,
            'text-z-fg hover:bg-z-surface hover:text-z-fg items-center rounded-xl px-3 py-2.5'
          )}
        >
          <span className='flex min-w-0 items-center gap-2.5'>
            <ZAvatar initials={tr.initials} tone={tr.tone} size='sm' />
            <span className='min-w-0'>
              <span className='block truncate text-[13px] font-medium'>{tr.name}</span>
              {!tr.signedIn && <NotSignedIn />}
            </span>
            {tr.isNew && (
              <ZPill
                tone='info'
                // No room for both marks beside the name on phones
                className={cn('h-5 text-[11px]', !tr.signedIn && 'max-[700px]:hidden')}
              >
                {t('new')}
              </ZPill>
            )}
          </span>
          <span className='num text-right text-[12px]'>{formatMetric(tr.lots)}</span>
          <span className='num text-z-primary-text text-right text-[12px] font-semibold'>
            {formatMetric(tr.flow?.mine ?? null)}
          </span>
        </Link>
      ))}
      {agent.traders.length > PANEL_ROWS && (
        <button
          type='button'
          aria-expanded={showAll}
          onClick={() => setShowAll(!showAll)}
          className={cn(
            zText.link,
            'focus-visible:outline-z-primary block cursor-pointer rounded-lg px-3 py-2.5 text-[12px] font-semibold focus-visible:outline-2'
          )}
        >
          {showAll ? t('showLess') : t('viewAll', { count: agent.traderCount })}
        </button>
      )}
    </div>
  );
}
