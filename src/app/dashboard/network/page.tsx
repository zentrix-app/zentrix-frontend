import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { ROUTES } from '@/config/routes';
import { BranchPage } from '@/features/network/components/branch-page';
import { NetworkOverviewPage } from '@/features/network/components/network-overview-page';
import { tierOfPersona } from '@/lib/view-persona';
import { getViewPersona } from '@/lib/view-persona.server';

export async function generateMetadata(): Promise<Metadata> {
  const tier = tierOfPersona(await getViewPersona());
  const t = await getTranslations(tier === 'F1' ? 'network.branch.metadata' : 'network.metadata');
  return {
    title: t('title'),
    description: t('description')
  };
}

export default async function NetworkPage() {
  const persona = await getViewPersona();
  const tier = tierOfPersona(persona);
  // Traders have no tree page
  if (tier === 'F2') redirect(ROUTES.DASHBOARD.OVERVIEW);
  if (tier === 'F1') return <BranchPage persona={persona} />;

  return <NetworkOverviewPage persona={persona} />;
}
