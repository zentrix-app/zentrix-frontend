import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { OverviewStatsCards } from '@/features/overview/components/overview-stats-cards';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('overview');
  return {
    title: t('title'),
    description: t('pageDescription')
  };
}

export default function OverviewPage() {
  return <OverviewStatsCards />;
}
