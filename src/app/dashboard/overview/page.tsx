import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { CashflowAgentView } from '@/features/cashflow-agent';
import { getViewPersona } from '@/lib/view-persona.server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('cashflowAgent.meta');
  return {
    title: t('title'),
    description: t('description')
  };
}

export default async function OverviewPage() {
  const [persona, locale] = await Promise.all([getViewPersona(), getLocale()]);
  return <CashflowAgentView persona={persona} locale={locale} />;
}
