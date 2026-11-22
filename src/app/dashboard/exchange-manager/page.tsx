import { ExchangeManagerView } from '@/features/exchange-manager/components/exchange-manager-view';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('exchange.metadata');
  return {
    title: t('title'),
    description: t('description')
  };
}

export default function ExchangeManagerPage() {
  return <ExchangeManagerView />;
}
