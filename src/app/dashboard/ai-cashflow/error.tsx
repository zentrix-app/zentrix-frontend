'use client';

import { useTranslations } from 'next-intl';
import {
  DashboardErrorView,
  type DashboardErrorProps
} from '@/components/layout/dashboard-error-view';

export default function OverviewError(props: DashboardErrorProps) {
  const t = useTranslations('common');
  return (
    <DashboardErrorView {...props} title={t('dashboard')} description={t('dashboardDescription')} />
  );
}
