'use client';

import { useTranslations } from 'next-intl';
import {
  DashboardErrorView,
  type DashboardErrorProps
} from '@/components/layout/dashboard-error-view';

export default function NotificationsError(props: DashboardErrorProps) {
  const t = useTranslations('notificationsCenter');
  return <DashboardErrorView {...props} title={t('title')} description={t('meta')} />;
}
