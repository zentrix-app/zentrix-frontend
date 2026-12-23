import * as React from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import {
  ZCard,
  ZCardBody,
  ZCardHeader,
  ZIconTile,
  type ZTone
} from '@/components/zentrix/primitives';
import { ROUTES, tradeDetailHref } from '@/config/routes';
import { formatAmount, formatPercent, formatSigned } from '@/lib/format-number';
import type { ActivityItem } from '../types';

interface ActivityFeedProps {
  items: ActivityItem[];
  // Shown when there is nothing yet
  emptyHint?: string;
}

interface ActivityRow {
  id: string;
  tone: ZTone;
  icon: React.ReactNode;
  title: string;
  description: string;
  href: string;
}

type TranslationFn = ReturnType<typeof useTranslations>;

const ACTIVITY_ROW_BUILDERS = {
  commission: (
    item: Extract<ActivityItem, { kind: 'commission' }>,
    t: TranslationFn
  ): ActivityRow => ({
    id: item.id,
    tone: 'up',
    icon: <Icons.zCoins size={16} />,
    title: t('activity.commissionTitle', {
      amount: formatSigned(item.amount),
      currency: item.currency
    }),
    description: t('activity.commissionDesc', { ticket: item.ticket, name: item.trader }),
    href: ROUTES.DASHBOARD.TRADES
  }),
  linked: (item: Extract<ActivityItem, { kind: 'linked' }>, t: TranslationFn): ActivityRow => ({
    id: item.id,
    tone: 'info',
    icon: <Icons.zUserPlus size={16} />,
    title: t('activity.linkedTitle'),
    description: t('activity.linkedDesc', { trader: item.trader, agent: item.agent }),
    href: ROUTES.DASHBOARD.NETWORK
  }),
  joinedBranch: (
    item: Extract<ActivityItem, { kind: 'joinedBranch' }>,
    t: TranslationFn
  ): ActivityRow => ({
    id: item.id,
    tone: 'info',
    icon: <Icons.zUserPlus size={16} />,
    title: t('activity.linkedTitle'),
    description: t('activity.joinedBranchDesc', { trader: item.trader }),
    href: ROUTES.DASHBOARD.NETWORK
  }),
  clawback: (item: Extract<ActivityItem, { kind: 'clawback' }>, t: TranslationFn): ActivityRow => ({
    id: item.id,
    tone: 'down',
    icon: <Icons.zUndo size={16} />,
    title: t('activity.clawbackTitle', {
      amount: formatSigned(item.amount),
      currency: item.currency
    }),
    description: t('activity.clawbackDesc', {
      ticket: item.ticket,
      reason: t(`reasons.${item.reason}`)
    }),
    href: tradeDetailHref(item.ticket)
  }),
  withdrawal: (
    item: Extract<ActivityItem, { kind: 'withdrawal' }>,
    t: TranslationFn
  ): ActivityRow => ({
    id: item.id,
    tone: 'neu',
    icon: <Icons.zCheck size={16} />,
    title: t('activity.withdrawalTitle', {
      amount: formatAmount(item.amount),
      asset: item.asset
    }),
    description: t('activity.withdrawalDesc', {
      id: item.withdrawalId,
      count: item.confirmations
    }),
    href: ROUTES.DASHBOARD.WALLET
  }),
  r1Saved: (item: Extract<ActivityItem, { kind: 'r1Saved' }>, t: TranslationFn): ActivityRow => ({
    id: item.id,
    tone: 'neu',
    icon: <Icons.zLayers size={16} />,
    title: t('activity.r1Title'),
    description: t('activity.r1Desc', {
      name: item.agent,
      rate: formatPercent(item.rate),
      date: item.effectiveDate
    }),
    href: ROUTES.DASHBOARD.NETWORK
  }),
  r2Saved: (item: Extract<ActivityItem, { kind: 'r2Saved' }>, t: TranslationFn): ActivityRow => ({
    id: item.id,
    tone: 'neu',
    icon: <Icons.zLayers size={16} />,
    title: t('activity.r2Title'),
    description: t('activity.r2Desc', {
      rate: formatPercent(item.rate),
      date: item.effectiveDate
    }),
    href: ROUTES.DASHBOARD.NETWORK
  })
} as const;

export function ActivityFeed({ items, emptyHint }: ActivityFeedProps) {
  const t = useTranslations('home');

  const toRow = (item: ActivityItem): ActivityRow | null => {
    if (!item?.kind || !(item.kind in ACTIVITY_ROW_BUILDERS)) return null;
    const builder = ACTIVITY_ROW_BUILDERS[item.kind] as (
      item: ActivityItem,
      t: TranslationFn
    ) => ActivityRow;
    return builder(item, t);
  };

  const timeLabel = (time: ActivityItem['time']): string => {
    if (time.type === 'minutes') return t('activity.minutesAgo', { count: time.value });
    if (time.type === 'hours') return t('activity.hoursAgo', { count: time.value });
    return time.value;
  };

  return (
    <ZCard span={4} aria-label={t('activity.title')} className='min-h-[360px]'>
      <ZCardHeader
        title={t('activity.title')}
        action={
          items.length > 0 && (
            <Link
              href={ROUTES.DASHBOARD.AI_CASHFLOW}
              className='text-z-primary-text hover:text-z-fg text-[12px] font-semibold'
            >
              {t('activity.all')}
            </Link>
          )
        }
      />
      <ZCardBody className='pt-2'>
        {items.length === 0 && (
          <div className='flex flex-1 flex-col items-center justify-center gap-2.5 py-8 text-center'>
            <ZIconTile tone='neu'>
              <Icons.zClock size={18} />
            </ZIconTile>
            <span className='text-[13px] font-semibold'>{t('activity.emptyTitle')}</span>
            {emptyHint && (
              <span className='text-z-muted max-w-[260px] text-[12px]'>{emptyHint}</span>
            )}
          </div>
        )}
        {items.map((item) => {
          if (!item) return null;
          const row = toRow(item);
          if (!row) return null;
          return (
            <Link
              key={row.id}
              href={row.href}
              className='border-z-line-soft text-z-fg flex gap-3 border-t py-3 first:border-t-0'
            >
              <ZIconTile tone={row.tone} size='sm'>
                {row.icon}
              </ZIconTile>
              <span className='min-w-0 flex-1'>
                <span className='block text-[13px] font-semibold'>{row.title}</span>
                <span className='text-z-muted text-[11px]'>{row.description}</span>
              </span>
              <span className='text-z-muted text-[11px] whitespace-nowrap'>
                {timeLabel(item.time)}
              </span>
            </Link>
          );
        })}
      </ZCardBody>
    </ZCard>
  );
}
