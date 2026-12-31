import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { NotificationsView } from '@/features/notifications/components/notifications-view';
import { tierOfPersona } from '@/lib/view-persona';
import { getViewPersona } from '@/lib/view-persona.server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('notificationsCenter');
  return { title: t('meta') };
}

export default async function NotificationsPage() {
  return <NotificationsView tier={tierOfPersona(await getViewPersona())} />;
}
