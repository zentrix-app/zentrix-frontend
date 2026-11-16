import { ExchangeClient } from './exchange-client';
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
  return <ExchangeClient />;
}
