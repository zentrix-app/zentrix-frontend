import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ZAvatar, ZBar, ZPill, zText } from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { formatAmount } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { buildTraderTradesHref } from '../format';
import type { F1Agent } from '../types';

const ROW_COLS = 'grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_90px] gap-3';
// Top traders shown in the list view; the tree pages through the rest
const PANEL_ROWS = 6;

interface TraderPanelProps {
  agent: F1Agent;
}

export function TraderPanel({ agent }: TraderPanelProps) {
  const t = useTranslations('network.traders');
  const maxLots = Math.max(0, ...agent.traders.map((tr) => tr.lots));

  return (
    <div className='border-z-primary-line bg-z-primary-softer rounded-2xl border p-2'>
      <div className='flex flex-wrap items-center justify-between gap-2 px-3 pt-1.5 pb-2.5'>
        <span className='text-[13px] font-semibold'>
          {t('title', { count: agent.traderCount, name: agent.name })}
        </span>
        <span className='text-z-muted text-[11px]'>
          {agent.r2 === null ? t('metaNoDeal') : t('meta', { rate: agent.r2 })}
        </span>
      </div>
      <div className={cn(ROW_COLS, 'text-z-muted px-3 pb-1.5 text-[11px]')}>
        <span>{t('trader')}</span>
        <span>{t('lot')}</span>
        <span className='text-right'>{t('received')}</span>
      </div>
      {agent.traders.slice(0, PANEL_ROWS).map((tr) => (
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
            <span className='truncate text-[13px] font-medium'>{tr.name}</span>
            {tr.isNew && (
              <ZPill tone='info' className='h-5 text-[11px]'>
                {t('new')}
              </ZPill>
            )}
          </span>
          <span className='flex items-center gap-2'>
            <ZBar
              className='flex-1'
              value={maxLots > 0 ? Math.floor((tr.lots / maxLots) * 100) : 0}
              color='var(--z-info)'
            />
            <span className='num text-z-muted w-12 text-right text-[11px]'>
              {formatAmount(tr.lots)}
            </span>
          </span>
          <span className='num text-right text-[12px] font-semibold'>
            {formatAmount(tr.received)}
          </span>
        </Link>
      ))}
      <Link
        href={ROUTES.DASHBOARD.NETWORK}
        className={cn(zText.link, 'block px-3 py-2.5 text-[12px] font-semibold')}
      >
        {t('viewAll', { count: agent.traderCount })}
      </Link>
    </div>
  );
}
