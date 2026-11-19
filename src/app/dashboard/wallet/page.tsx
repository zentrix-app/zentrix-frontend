import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { WalletView } from '@/features/wallet-center/components/wallet-view';
import { getViewPersona } from '@/lib/view-persona.server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('walletCenter.metadata');
  return {
    title: t('title'),
    description: t('description')
  };
}

export default async function WalletPage() {
  return <WalletView persona={await getViewPersona()} />;
}
