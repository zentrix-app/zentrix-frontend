import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { SettingsView } from '@/features/settings-center/components/settings-view';
import { getViewPersona } from '@/lib/view-persona.server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('settingsCenter.metadata');
  return {
    title: t('title'),
    description: t('description')
  };
}

export default async function SettingsPage() {
  return <SettingsView persona={await getViewPersona()} />;
}
