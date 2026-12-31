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
import { useBrokerName } from '@/hooks/use-broker-name';
import { PersonaTier } from '@/lib/view-persona';
import { getAvailableFilters, matchesFilter, NotificationFilter } from '../filters';
import { formatDayLabel, getDayKeys, groupByDay, sortNewestFirst } from '../groups';
import { useNotificationStore } from '../store';
import { useMarkAllAsReadMutation, useNotificationsQuery } from '../queries';
import { NotificationChannelsCard } from './notification-channels-card';
import {
  NotificationGroups,
  NotificationListEmpty,
  NotificationListSkeleton
} from './notification-list';
import { NotificationStatus } from '../types';

export interface NotificationsViewProps {
  tier: PersonaTier;
}

export function NotificationsView({ tier }: NotificationsViewProps) {
  const t = useTranslations('notificationsCenter');
  const exchange = useBrokerName();
  const query = useNotificationsQuery();
  const storeNotifications = useNotificationStore((s) => s.notifications);
  const notifications = React.useMemo(() => {
    return storeNotifications.length > 0 ? storeNotifications : (query.data?.notifications ?? []);
  }, [storeNotifications, query.data?.notifications]);
  const markAsRead = useNotificationStore((s) => s.markAsRead);
  const markAll = useMarkAllAsReadMutation();
  const [filter, setFilter] = React.useState<NotificationFilter>(NotificationFilter.ALL);

  const unread = notifications.filter((n) => n.status === NotificationStatus.UNREAD).length;
  const groups = React.useMemo(
    () => groupByDay(sortNewestFirst(notifications.filter((n) => matchesFilter(n, filter)))),
    [notifications, filter]
  );

  const { today, yesterday } = getDayKeys();
  const titledGroups = groups.map((group) => ({
    ...group,
    title:
      group.key === today
        ? t('group.today')
        : group.key === yesterday
          ? t('group.yesterday')
          : formatDayLabel(group.items[0].createdAt)
  }));

  const onMarkAll = async (): Promise<void> => {
    if (await markAll.mutateAsync()) toast.success(t('markedAll'));
    else toast.error(t('markAllFailed'));
  };

  return (
    <PageContainer
      pageEyebrow={t('eyebrow', { exchange, count: unread })}
      pageTitle={t('title')}
      pageHeaderAction={
        <ZButton onClick={() => void onMarkAll()} disabled={unread === 0 || markAll.isPending}>
          <Icons.zCheck size={16} /> {t('markAll')}
        </ZButton>
      }
    >
      <ZGrid>
        <ZCard span={8} aria-label={t('listAria')}>
          <div className='flex flex-wrap items-center justify-between gap-3 px-6 pt-5 max-[700px]:px-4 max-[700px]:pt-4'>
            <ZSegmented
              ariaLabel={t('filterAria')}
              value={filter}
              onValueChange={setFilter}
              options={getAvailableFilters(tier === PersonaTier.F2).map((f) => ({
                value: f,
                label:
                  f === NotificationFilter.UNREAD && unread > 0 ? (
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
                <NotificationListSkeleton />
              ) : query.isError && notifications.length === 0 ? (
                <NotificationListEmpty message={t('loadError')} />
              ) : titledGroups.length === 0 ? (
                <NotificationListEmpty
                  message={filter === NotificationFilter.UNREAD ? t('emptyUnread') : t('empty')}
                />
              ) : (
                <NotificationGroups groups={titledGroups} onOpen={markAsRead} />
              )}
            </MotionSwap>
          </ZCardBody>
        </ZCard>
        <div className='col-span-12 flex flex-col gap-5 max-[700px]:gap-3 min-[1181px]:col-span-4'>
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
