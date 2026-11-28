'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { MotionSwap } from '@/components/zentrix/motion';

import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import {
  ZButton,
  ZCard,
  ZCardBody,
  ZGrid,
  ZNote,
  ZSegmented
} from '@/components/zentrix/primitives';
import type { PersonaTier } from '@/lib/view-persona';
import { useNotificationStore } from '../store';
import type { Notification, NotificationKind } from '../types';
import { useNotificationsQuery } from '../queries';
import { NotificationChannelsCard } from './notification-channels-card';
import { NotificationRow } from './notification-row';

type Filter = 'all' | 'unread' | 'money' | 'withdrawal' | 'network' | 'system';

const FILTER_KINDS: Record<Exclude<Filter, 'all' | 'unread'>, NotificationKind[]> = {
  money: ['commission', 'clawback'],
  withdrawal: ['withdrawal'],
  network: ['network'],
  system: ['system']
};

const dayKey = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });
const dayLabel = new Intl.DateTimeFormat('vi-VN', {
  weekday: 'long',
  day: '2-digit',
  month: '2-digit',
  timeZone: 'Asia/Ho_Chi_Minh'
});

function parseSafeDate(iso?: string | null): Date {
  if (!iso) return new Date();
  const d = new Date(iso);
  return isNaN(d.getTime()) ? new Date() : d;
}

function matches(n: Notification, filter: Filter): boolean {
  if (filter === 'all') return true;
  if (filter === 'unread') return n.status === 'unread';
  return FILTER_KINDS[filter].includes(n.kind ?? 'system');
}

export interface NotificationsViewProps {
  exchange: string;
  tier: PersonaTier;
}

export function NotificationsView({ exchange, tier }: NotificationsViewProps) {
  const t = useTranslations('notificationsCenter');
  const query = useNotificationsQuery();
  const storeNotifications = useNotificationStore((s) => s.notifications);
  const notifications = React.useMemo(() => {
    return storeNotifications.length > 0 ? storeNotifications : (query.data?.notifications ?? []);
  }, [storeNotifications, query.data?.notifications]);
  const markAsRead = useNotificationStore((s) => s.markAsRead);
  const markAllAsRead = useNotificationStore((s) => s.markAllAsRead);
  const [filter, setFilter] = React.useState<Filter>('all');

  const unread = notifications.filter((n) => n.status === 'unread').length;
  const visible = React.useMemo(() => {
    return notifications
      .filter((n) => matches(n, filter))
      .toSorted(
        (a, b) => parseSafeDate(b.createdAt).getTime() - parseSafeDate(a.createdAt).getTime()
      );
  }, [notifications, filter]);

  // Network events don't exist for traders
  const filters: Filter[] =
    tier === 'F2'
      ? ['all', 'unread', 'money', 'withdrawal', 'system']
      : ['all', 'unread', 'money', 'withdrawal', 'network', 'system'];

  const now = new Date();
  const today = dayKey.format(now);
  const yesterday = dayKey.format(new Date(now.getTime() - 86_400_000));
  const groups = visible.reduce<{ key: string; items: Notification[] }[]>((acc, n) => {
    const key = dayKey.format(parseSafeDate(n.createdAt));
    const last = acc[acc.length - 1];
    if (last && last.key === key) last.items.push(n);
    else acc.push({ key, items: [n] });
    return acc;
  }, []);

  const groupTitle = (key: string, sample: string): string => {
    if (key === today) return t('group.today');
    if (key === yesterday) return t('group.yesterday');
    const label = dayLabel.format(parseSafeDate(sample));
    return label.charAt(0).toUpperCase() + label.slice(1);
  };

  const onMarkAll = (): void => {
    markAllAsRead();
    toast.success(t('markedAll'));
  };

  return (
    <PageContainer
      pageEyebrow={t('eyebrow', { exchange, count: unread })}
      pageTitle={t('title')}
      pageHeaderAction={
        <ZButton onClick={onMarkAll} disabled={unread === 0}>
          <Icons.zCheck size={16} /> {t('markAll')}
        </ZButton>
      }
    >
      <ZGrid>
        <ZCard span={8} aria-label={t('listAria')}>
          <div className='flex flex-wrap items-center justify-between gap-3 px-6 pt-5'>
            <ZSegmented
              ariaLabel={t('filterAria')}
              value={filter}
              onValueChange={setFilter}
              options={filters.map((f) => ({
                value: f,
                label:
                  f === 'unread' && unread > 0 ? (
                    <span className='inline-flex items-center gap-1.5'>
                      {t('filter.unread')}
                      <span className='bg-z-badge inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[11px] font-bold text-white'>
                        {unread}
                      </span>
                    </span>
                  ) : (
                    t(`filter.${f}`)
                  )
              }))}
              className='max-w-full overflow-x-auto'
            />
          </div>
          <ZCardBody className='pt-4'>
            <MotionSwap swapKey={filter} className='flex flex-col gap-5'>
              {query.isLoading && notifications.length === 0 ? (
                <div className='flex flex-col gap-2 p-2'>
                  <div className='bg-z-surface-sub border-z-line flex h-16 animate-pulse items-center rounded-xl border' />
                  <div className='bg-z-surface-sub border-z-line flex h-16 animate-pulse items-center rounded-xl border' />
                  <div className='bg-z-surface-sub border-z-line flex h-16 animate-pulse items-center rounded-xl border' />
                </div>
              ) : groups.length === 0 ? (
                <div className='text-z-muted flex flex-col items-center gap-2 py-14 text-[13px]'>
                  <Icons.zBell size={28} className='opacity-50' />
                  {filter === 'unread' ? t('emptyUnread') : t('empty')}
                </div>
              ) : (
                groups.map((group) => (
                  <section
                    key={group.key}
                    aria-label={groupTitle(group.key, group.items[0].createdAt)}
                  >
                    <div className='text-z-muted mb-1.5 px-3 text-[11px] font-semibold tracking-[0.06em] uppercase'>
                      {groupTitle(group.key, group.items[0].createdAt)}
                    </div>
                    <div className='flex flex-col gap-1'>
                      {group.items.map((n) => (
                        <NotificationRow key={n.id} notification={n} onOpen={markAsRead} />
                      ))}
                    </div>
                  </section>
                ))
              )}
            </MotionSwap>
          </ZCardBody>
        </ZCard>
        <div className='col-span-12 flex flex-col gap-5 min-[1181px]:col-span-4'>
          <NotificationChannelsCard />
          <ZNote className='text-[12px]'>
            <span className='text-z-muted mt-0.5'>
              <Icons.zInfo size={16} />
            </span>
            <span className='text-z-text2'>{t('tip')}</span>
          </ZNote>
        </div>
      </ZGrid>
    </PageContainer>
  );
}
