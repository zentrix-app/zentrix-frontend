import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { SupportView } from '@/features/support/components/support-view';
import { parseTicketPrefill } from '@/features/support/mappers';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('support');
  return { title: t('title'), description: t('description') };
}

interface SupportPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function SupportPage({ searchParams }: SupportPageProps) {
  return <SupportView prefill={parseTicketPrefill(await searchParams)} />;
}
