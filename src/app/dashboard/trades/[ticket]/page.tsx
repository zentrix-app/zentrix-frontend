import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { TradeDetailView } from '@/features/trades/components/trade-detail-view';
import { getMockTrade } from '@/features/trades/data/mock';
import { getViewPersona } from '@/lib/view-persona.server';

interface TradeDetailPageProps {
  params: Promise<{ ticket: string }>;
}

export async function generateMetadata({ params }: TradeDetailPageProps): Promise<Metadata> {
  const { ticket } = await params;
  const t = await getTranslations('trade.meta');
  return {
    title: t('title', { ticket }),
    description: t('description', { ticket })
  };
}

export default async function TradeDetailPage({ params }: TradeDetailPageProps) {
  const { ticket } = await params;
  // Each role only gets its own slice of the trade; null when the trade is outside it
  const trade = getMockTrade(ticket, await getViewPersona());
  if (!trade) notFound();

  return <TradeDetailView trade={trade} />;
}
