import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { HomeView } from '@/features/home/components/home-view';
import { HomeViewF1 } from '@/features/home/components/home-view-f1';
import { HomeViewF2 } from '@/features/home/components/home-view-f2';
import { HomeViewF2Unlinked } from '@/features/home/components/home-view-f2-unlinked';
import { getViewPersona } from '@/lib/view-persona.server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('home.meta');
  return {
    title: t('title'),
    description: t('description')
  };
}

export default async function OverviewPage() {
  const persona = await getViewPersona();
  if (persona === 'f1') return <HomeViewF1 persona={persona} />;
  if (persona === 'f2') return <HomeViewF2 persona={persona} />;
  if (persona === 'f2-unlinked') return <HomeViewF2Unlinked persona={persona} />;
  return <HomeView persona={persona} />;
}
