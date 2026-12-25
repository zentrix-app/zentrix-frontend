import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { TicketView } from '@/features/support/components/ticket-view';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('support');
  return { title: t('title'), description: t('description') };
}

interface SupportTicketPageProps {
  params: Promise<{ id: string }>;
}

export default async function SupportTicketPage({ params }: SupportTicketPageProps) {
  return <TicketView ticketId={(await params).id} />;
}
