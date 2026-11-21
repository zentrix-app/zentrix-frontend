import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { getCurrentTenant } from '@/config/current-tenant';
import { NotificationsView } from '@/features/notifications/components/notifications-view';
import { tierOfPersona } from '@/lib/view-persona';
import { getViewPersona } from '@/lib/view-persona.server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('notificationsCenter');
  return { title: t('meta') };
}

export default async function NotificationsPage() {
  const [persona, tenant] = await Promise.all([
    getViewPersona(),
    Promise.resolve(getCurrentTenant())
  ]);
  return <NotificationsView exchange={tenant.exchange.name} tier={tierOfPersona(persona)} />;
}
