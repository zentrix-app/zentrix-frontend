import * as React from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import {
  ZButton,
  ZCard,
  ZCardBody,
  ZCardHeader,
  ZIconTile,
  zCountBadge,
  type ZTone
} from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { formatAmount, formatPercent, formatSigned } from '@/lib/format-number';
import type { ActionItem } from '../types';

interface ActionItemsProps {
  items: ActionItem[];
}

interface ActionRow {
  id: string;
  tone: ZTone;
  icon: React.ReactNode;
  title: string;
  description: string;
  cta: string;
  href: string;
}

type TranslationFn = ReturnType<typeof useTranslations>;

const ACTION_ITEM_BUILDERS = {
  unlinked: (item: Extract<ActionItem, { kind: 'unlinked' }>, t: TranslationFn): ActionRow => ({
    id: item.id,
    tone: 'warn',
    icon: <Icons.zLink size={18} />,
    title: t('actions.unlinkedTitle', { count: item.count }),
    description: t('actions.unlinkedDesc', { pct: formatPercent(item.keepPct) }),
    cta: t('actions.view'),
    href: ROUTES.DASHBOARD.NETWORK
  }),
  idleTraders: (
    item: Extract<ActionItem, { kind: 'idleTraders' }>,
    t: TranslationFn
  ): ActionRow => ({
    id: item.id,
    tone: 'warn',
    icon: <Icons.zUsers size={18} />,
    title: t('actions.idleTitle', { count: item.count }),
    description: t('actions.idleDesc'),
    cta: t('actions.view'),
    href: ROUTES.DASHBOARD.NETWORK
  }),
  invite: (item: Extract<ActionItem, { kind: 'invite' }>, t: TranslationFn): ActionRow => ({
    id: item.id,
    tone: 'pri',
    icon: <Icons.zUserPlus size={18} />,
    title: t('actions.inviteTitle', { code: item.code }),
    description: t('actions.inviteDesc', { count: item.linkedThisMonth }),
    cta: t('actions.view'),
    href: ROUTES.DASHBOARD.NETWORK
  }),
  clawback: (item: Extract<ActionItem, { kind: 'clawback' }>, t: TranslationFn): ActionRow => ({
    id: item.id,
    tone: 'down',
    icon: <Icons.zUndo size={18} />,
    title: t('actions.clawbackTitle', {
      amount: formatSigned(item.amount),
      currency: item.currency
    }),
    description: t('actions.clawbackDesc', {
      ticket: item.ticket,
      reason: t(`reasons.${item.reason}`)
    }),
    cta: t('actions.details'),
    href: `${ROUTES.DASHBOARD.TRADES}/${item.ticket}`
  }),
  withdrawal: (item: Extract<ActionItem, { kind: 'withdrawal' }>, t: TranslationFn): ActionRow => ({
    id: item.id,
    tone: 'info',
    icon: <Icons.zClock size={18} />,
    title: t('actions.withdrawalTitle', {
      amount: formatAmount(item.amount),
      asset: item.asset
    }),
    description: t('actions.withdrawalDesc', {
      done: item.confirmations,
      total: item.requiredConfirmations
    }),
    cta: t('actions.track'),
    href: ROUTES.DASHBOARD.WALLET
  })
} as const;

export function ActionItems({ items }: ActionItemsProps) {
  const t = useTranslations('home');

  const rows = items
    .filter((item): item is ActionItem =>
      Boolean(item && item.kind && item.kind in ACTION_ITEM_BUILDERS)
    )
    .map((item): ActionRow => {
      const builder = ACTION_ITEM_BUILDERS[item.kind] as (
        item: ActionItem,
        t: TranslationFn
      ) => ActionRow;
      return builder(item, t);
    });

  return (
    <ZCard span={4} aria-label={t('actions.title')} className='min-h-[340px]'>
      <ZCardHeader
        title={t('actions.title')}
        action={<span className={zCountBadge}>{items.length}</span>}
      />
      <ZCardBody className='gap-2.5'>
        {rows.length === 0 ? (
          <div className='flex h-[200px] items-center justify-center text-center'>
            <p className='text-z-muted text-sm'>Không có việc tồn đọng</p>
          </div>
        ) : (
          rows.map((row) => (
            <div key={row.id} className='bg-z-sunken flex items-center gap-3 rounded-[14px] p-3'>
              <ZIconTile tone={row.tone}>{row.icon}</ZIconTile>
              <span className='min-w-0 flex-1'>
                <span className='block text-[13px] font-semibold'>{row.title}</span>
                <span className='text-z-muted text-[11px]'>{row.description}</span>
              </span>
              <ZButton asChild size='sm'>
                <Link href={row.href}>{row.cta}</Link>
              </ZButton>
            </div>
          ))
        )}
      </ZCardBody>
    </ZCard>
  );
}
