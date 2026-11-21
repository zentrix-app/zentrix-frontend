import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { TradeDetailView } from '@/features/trades/components/trade-detail-view';
import { tradesService } from '@/features/trades/service';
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
  // Each role only gets its own slice of the trade from live backend; null when outside scope
  const persona = await getViewPersona();
  const trade = await tradesService.getTrade(ticket, persona);
  if (!trade) notFound();

  return <TradeDetailView trade={trade} />;
}
